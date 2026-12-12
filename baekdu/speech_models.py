"""One resident model. Both Qwen language modes share the same weights."""
import gc
import pathlib
import torch

paths = {'base':'qwen3-asr-1.7b', 'mix':'qwen3-asr-1.7b',
         'univa':'univa-ko', 'buzz':'buzz-ko'}
active = model = processor = None


def load(name):
    global active, model, processor
    if name == active:
        return
    folder = str(pathlib.Path(name).resolve())
    if model is not None:
        active = model = processor = None
        gc.collect()
        torch.cuda.empty_cache()
    if name == 'buzz-ko':
        from transformers import WhisperForConditionalGeneration, WhisperProcessor
        processor = WhisperProcessor.from_pretrained(folder, local_files_only=True)
        model = WhisperForConditionalGeneration.from_pretrained(
            folder, dtype=torch.float16, local_files_only=True).to('cuda').eval()
    else:
        from qwen_asr import Qwen3ASRModel
        model = Qwen3ASRModel.from_pretrained(
            folder, dtype=torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16,
            device_map='cuda:0',
            max_inference_batch_size=1, max_new_tokens=240)
    active = name


def transcribe(profile, samples):
    load(paths[profile])
    with torch.inference_mode():
        if profile == 'buzz':
            batch = processor(samples, sampling_rate=16000, return_tensors='pt',
                              return_attention_mask=True)
            tokens = model.generate(
                batch.input_features.to('cuda', torch.float16),
                attention_mask=batch.attention_mask.to('cuda'), language='ko',
                task='transcribe', do_sample=False, num_beams=5, max_new_tokens=240)
            return processor.batch_decode(tokens, skip_special_tokens=True)[0].strip()
        language = None if profile == 'mix' else 'Korean'
        return model.transcribe(audio=(samples, 16000), language=language)[0].text.strip()
