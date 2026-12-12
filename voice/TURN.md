# 말끝 감지와 받아쓰기

**연속 듣기** 또는 한 문장의 **자동 종료**가 켜져 있으면 아래 과정이 동작합니다.

1. 브라우저가 [Silero VAD](https://github.com/snakers4/silero-vad)를 별도 작업 스레드에서 실행합니다. 16 kHz 입력에서 사람의 목소리를 찾고 첫소리가 잘리지 않도록 직전 0.6초를 함께 보관합니다.
2. 말이 약 0.25초 멈추면 최근 최대 8초를 허브 PC가 받아 [Smart Turn v3.2 CPU](https://huggingface.co/pipecat-ai/smart-turn-v3)로 문장이 끝났는지 추정합니다. 이때는 받아쓰기를 요청하지 않습니다. 말을 이으면 이전 판정을 취소합니다.
3. 문장이 끝났다고 판단하면 총 약 0.5초, 이어질 것으로 판단하면 총 약 1.5초의 침묵을 기다립니다. 판정이 늦거나 불가능하면 약 0.85초가 기준입니다. 실제 대기 시간은 음성 감지의 여운, 네트워크, 모델 준비 시간에 따라 달라집니다.
4. 완성된 음성 한 구간만 선택한 인식기로 보냅니다. 자동 전송을 끄면 입력창에서 확인하고 “보내기”로 전달합니다. 다른 세션은 별도로 “작업 전송”을 확인해야 합니다.

**파형만 표시**는 두 모델과 서버 전송을 모두 생략합니다. 모델 준비에 실패하면 기본 감지로 전환합니다. 허브 PC의 판정 프로세스는 90초 동안 요청이 없으면 종료합니다.

## 다른 PC에 설치

새 PC에서는 HUD가 사용하는 Python 3.12 환경에서 다음을 실행합니다. 실행 파일은 기본 `python`이며 `SIGNAL_PYTHON`으로 바꿀 수 있습니다.

```powershell
python -I -m pip install numpy==2.4.6 onnxruntime==1.26.0
python -I -B voice/turn_install.py
```

설치기는 모델과 [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) 파일의 해시를 확인하고 라이선스와 함께 `~/.signal-hud/voice/turn-v1`에 둡니다. 브라우저는 HUD에서 필요한 파일만 받습니다. 새로고침 후 마이크를 켜면 **Silero · Smart Turn** 표시가 나옵니다.
