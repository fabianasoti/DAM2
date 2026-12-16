# Afinado (fine-tuning) de un modelo Qwen con LoRA.
#   - Con GPU NVIDIA (CUDA): QLoRA, el modelo se carga en 4 bits. Es el modo normal.
#   - Con GPU AMD (ROCm): LoRA con el modelo en 16 bits (bitsandbytes no es fiable en AMD). Con 16 GB de VRAM
#     caben bien los modelos de hasta 3B.
#   - Sin GPU: LoRA en CPU con el modelo completo. Solo sirve para PRUEBAS con el modelo más pequeño
#     (Qwen2.5-0.5B) y unos pocos ejemplos: es muchísimo más lento.
#
# Este programa se ejecuta APARTE (como subproceso de afinado.py): así, al terminar, se libera
# toda la memoria de la GPU y, si algo falla, no se cae el servidor web.
# Informa de su avance escribiendo líneas que empiezan por "@@" con un JSON.
#
# Uso: python entrenar.py configuracion.json
#
# Pasos: descargar modelo base -> tokenizar dataset -> entrenar adaptador LoRA -> fusionarlo con el modelo
import gc
import json
import os
import shutil
import sys
import time
from pathlib import Path

os.environ["TOKENIZERS_PARALLELISM"] = "false"
os.environ["PYTORCH_CUDA_ALLOC_CONF"] = "expandable_segments:True"

SEMILLA = 42


def informar(tipo, **datos):
    # El "\n" inicial evita que el aviso se pegue a una barra de progreso que no haya terminado su línea
    print("\n@@" + json.dumps({"tipo": tipo, **datos}, ensure_ascii=False), flush=True)


def progreso(porcentaje, mensaje):
    informar("progreso", pct=round(porcentaje, 1), msg=mensaje)


def liberar_memoria():
    import torch
    gc.collect()
    if torch.cuda.is_available():
        torch.cuda.empty_cache()


# ---------- 1. Dataset ----------

def preparar_dataset(registros, tokenizador, sistema, contexto):
    # Cada ejemplo = mensaje de sistema + pregunta + respuesta, con el formato de chat del modelo.
    # Solo se calcula el error (loss) sobre la respuesta: la pregunta se marca con -100 (se ignora).
    from datasets import Dataset

    ejemplos, descartados = [], 0

    for registro in registros:
        base = [{"role": "system", "content": sistema}, {"role": "user", "content": registro["question"]}]
        prompt = tokenizador.apply_chat_template(base, tokenize=False, add_generation_prompt=True)
        completo = tokenizador.apply_chat_template(
            base + [{"role": "assistant", "content": registro["answer"]}],
            tokenize=False, add_generation_prompt=False)
        if not completo.startswith(prompt):
            completo = prompt + registro["answer"] + tokenizador.eos_token + "\n"

        ids_prompt = tokenizador(prompt, add_special_tokens=False)["input_ids"]
        ids = tokenizador(completo, add_special_tokens=False)["input_ids"]
        if len(ids) > contexto:
            descartados += 1
            continue

        longitud_prompt = 0
        for a, b in zip(ids_prompt, ids):
            if a != b:
                break
            longitud_prompt += 1
        etiquetas = [-100] * longitud_prompt + ids[longitud_prompt:]
        if all(e == -100 for e in etiquetas):
            descartados += 1
            continue
        ejemplos.append({"input_ids": ids, "attention_mask": [1] * len(ids), "labels": etiquetas})

    print("Ejemplos utilizables: %d (descartados por longitud: %d)" % (len(ejemplos), descartados), flush=True)
    if len(ejemplos) < 10:
        raise RuntimeError("Hay menos de 10 ejemplos utilizables. Genera más preguntas o sube el contexto.")
    return Dataset.from_list(ejemplos).train_test_split(test_size=0.1, seed=SEMILLA)


def crear_collator(tokenizador):
    # Agrupa ejemplos de distinta longitud rellenándolos hasta la del más largo del grupo
    import torch

    def collator(ejemplos):
        largo = max(len(e["input_ids"]) for e in ejemplos)
        largo = (largo + 7) // 8 * 8
        lote = {"input_ids": [], "attention_mask": [], "labels": []}
        for e in ejemplos:
            falta = largo - len(e["input_ids"])
            lote["input_ids"].append(e["input_ids"] + [tokenizador.pad_token_id] * falta)
            lote["attention_mask"].append(e["attention_mask"] + [0] * falta)
            lote["labels"].append(e["labels"] + [-100] * falta)
        return {clave: torch.tensor(valor, dtype=torch.long) for clave, valor in lote.items()}

    return collator


# ---------- 2. Entrenamiento ----------

def crear_callback(inicio_pct, fin_pct):
    from transformers import TrainerCallback

    class Avance(TrainerCallback):
        def on_train_begin(self, args, state, control, **kwargs):
            self.t0 = time.time()

        def on_step_end(self, args, state, control, **kwargs):
            hecho = state.global_step / max(1, state.max_steps)
            transcurrido = time.time() - self.t0
            restante = transcurrido / max(hecho, 1e-9) - transcurrido
            progreso(inicio_pct + (fin_pct - inicio_pct) * hecho,
                     "Entrenando: paso %d/%d (época %.1f) · quedan ~%d min"
                     % (state.global_step, state.max_steps, state.epoch or 0, restante // 60))

        def on_log(self, args, state, control, logs=None, **kwargs):
            if logs and "loss" in logs:
                informar("metrica", paso=state.global_step, loss=round(logs["loss"], 4))
            if logs and "eval_loss" in logs:
                print("Validación: eval_loss = %.4f" % logs["eval_loss"], flush=True)

    return Avance()


def entrenar(cfg, registros):
    import torch
    from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training
    from transformers import (AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig,
                              Trainer, TrainingArguments, set_seed)

    set_seed(SEMILLA)
    perfil = cfg["perfil"]
    gpu = torch.cuda.is_available()          # también es True con PyTorch para ROCm (AMD)
    amd = gpu and getattr(torch.version, "hip", None) is not None
    cuatro_bits = gpu and not amd
    bf16 = gpu and torch.cuda.is_bf16_supported()
    tipo = (torch.bfloat16 if bf16 else torch.float16) if gpu else torch.float32
    if not gpu:
        print("AVISO: no hay GPU con CUDA. Se entrena con el procesador (modo de prueba, lento).", flush=True)

    tokenizador = AutoTokenizer.from_pretrained(cfg["modelo_base"])
    if tokenizador.pad_token is None:
        tokenizador.pad_token = tokenizador.eos_token
    tokenizador.padding_side = "right"

    progreso(8, "Preparando el dataset")
    datos = preparar_dataset(registros, tokenizador, cfg["sistema"], perfil["contexto"])

    if gpu and amd:
        progreso(10, "Cargando el modelo base en 16 bits (GPU AMD)")
        modelo = AutoModelForCausalLM.from_pretrained(
            cfg["modelo_base"], device_map={"": 0}, torch_dtype=tipo, attn_implementation="sdpa")
        modelo.config.use_cache = False
        modelo.gradient_checkpointing_enable(gradient_checkpointing_kwargs={"use_reentrant": False})
        modelo.enable_input_require_grads()
    elif gpu:
        progreso(10, "Cargando el modelo base en 4 bits")
        modelo = AutoModelForCausalLM.from_pretrained(
            cfg["modelo_base"], device_map={"": 0}, torch_dtype=tipo, attn_implementation="sdpa",
            quantization_config=BitsAndBytesConfig(
                load_in_4bit=True, bnb_4bit_quant_type="nf4",
                bnb_4bit_use_double_quant=True, bnb_4bit_compute_dtype=tipo))
        modelo.config.use_cache = False
        modelo = prepare_model_for_kbit_training(
            modelo, use_gradient_checkpointing=True, gradient_checkpointing_kwargs={"use_reentrant": False})
    else:
        progreso(10, "Cargando el modelo base en el procesador")
        modelo = AutoModelForCausalLM.from_pretrained(cfg["modelo_base"], torch_dtype=tipo)
        modelo.config.use_cache = False
    modelo = get_peft_model(modelo, LoraConfig(
        r=perfil["rank"], lora_alpha=perfil["rank"] * 2, lora_dropout=0.05, bias="none", task_type="CAUSAL_LM",
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"]))
    modelo.print_trainable_parameters()

    argumentos = TrainingArguments(
        output_dir=cfg["checkpoints"], num_train_epochs=perfil["epochs"],
        per_device_train_batch_size=1, per_device_eval_batch_size=1,
        gradient_accumulation_steps=perfil["acumulacion"], learning_rate=perfil["learning_rate"],
        warmup_ratio=0.05, lr_scheduler_type="cosine", weight_decay=0.01, max_grad_norm=0.3,
        optim="paged_adamw_8bit" if cuatro_bits else "adamw_torch", bf16=bf16, fp16=gpu and not bf16, use_cpu=not gpu,
        gradient_checkpointing=gpu, gradient_checkpointing_kwargs={"use_reentrant": False},
        logging_steps=2, save_strategy="epoch", eval_strategy="epoch", save_total_limit=1,
        load_best_model_at_end=True, metric_for_best_model="eval_loss", greater_is_better=False,
        report_to="none", disable_tqdm=True, dataloader_num_workers=0, remove_unused_columns=False, seed=SEMILLA)

    entrenador = Trainer(
        model=modelo, args=argumentos, train_dataset=datos["train"], eval_dataset=datos["test"],
        data_collator=crear_collator(tokenizador), processing_class=tokenizador,
        callbacks=[crear_callback(12, 85)])
    resultado = entrenador.train()
    entrenador.save_model(cfg["adaptador"])
    tokenizador.save_pretrained(cfg["adaptador"])
    metricas = {"entrenamiento": resultado.metrics, "validacion": entrenador.evaluate(),
                "ejemplos": len(registros), "perfil": perfil, "modelo_hf": cfg["modelo_hf"]}
    Path(cfg["metricas"]).write_text(json.dumps(metricas, indent=2, ensure_ascii=False), encoding="utf-8")


# ---------- 3. Fusión del adaptador con el modelo ----------

def fusionar(cfg):
    # El adaptador LoRA son solo "retoques" al modelo; para convertirlo a GGUF hay que aplicarlos
    # a los pesos originales y guardar un modelo completo. Se hace en CPU y en 16 bits.
    import psutil
    import torch
    from peft import PeftModel
    from transformers import AutoModelForCausalLM, AutoTokenizer

    liberar_memoria()
    pesos = sum(p.stat().st_size for p in Path(cfg["modelo_base"]).glob("*.safetensors"))
    if psutil.virtual_memory().available < pesos * 1.3 + 1024 ** 3:
        raise RuntimeError("RAM insuficiente para fusionar el modelo. Cierra programas y repite el afinado.")

    progreso(86, "Fusionando el adaptador con el modelo base")
    modelo = AutoModelForCausalLM.from_pretrained(cfg["modelo_base"], torch_dtype=torch.float16, device_map=None)
    modelo = PeftModel.from_pretrained(modelo, cfg["adaptador"], device_map=None, is_trainable=False)
    modelo = modelo.merge_and_unload(safe_merge=True)
    modelo.config.use_cache = True

    destino = Path(cfg["fusionado"])
    if destino.exists():
        shutil.rmtree(destino)
    modelo.save_pretrained(str(destino), safe_serialization=True, max_shard_size="2GB")
    AutoTokenizer.from_pretrained(cfg["adaptador"]).save_pretrained(str(destino))
    progreso(100, "Modelo fusionado")


def principal():
    cfg = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    registros = [json.loads(l) for l in Path(cfg["dataset"]).read_text(encoding="utf-8").splitlines() if l.strip()]

    progreso(0, "Descargando el modelo base %s" % cfg["modelo_hf"])
    from huggingface_hub import snapshot_download
    snapshot_download(repo_id=cfg["modelo_hf"], local_dir=cfg["modelo_base"],
                      allow_patterns=["*.json", "*.safetensors", "*.txt", "*.model", "*.tiktoken"])

    entrenar(cfg, registros)
    liberar_memoria()
    fusionar(cfg)


if __name__ == "__main__":
    try:
        principal()
    except Exception as error:
        print("ERROR: %s" % error, flush=True)
        raise
