"""Cohere uses a separate Transformers version. Run only in the queue worker."""
from pathlib import Path
import os
import torch

def load():
    from transformers import AutoModelForSpeechSeq2Seq, AutoProcessor
    if not os.getenv('CCD_GPU_TICKET') or torch.cuda.device_count()!=1:
        raise RuntimeError('GPU queue')
    folder=str(Path('cohere2').resolve())
    processor=AutoProcessor.from_pretrained(folder, local_files_only=True)
    model=AutoModelForSpeechSeq2Seq.from_pretrained(
        folder, dtype=torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16, local_files_only=True).to('cuda').eval()

    @torch.inference_mode()
    def run(samples, language='ko'):
        inputs=processor.apply_transcription_request(samples,language=language)
        inputs=inputs.to(model.device,dtype=model.dtype)
        tokens=model.generate(**inputs)
        result=processor.decode(tokens,skip_special_tokens=True,
                                audio_chunk_index=inputs['audio_chunk_index'])
        return result[0].strip()
    return run
