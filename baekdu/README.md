# 다른 GPU 서버에 음성 인식 설치하기

브라우저가 한 발화 분량의 PCM을 허브 PC에 보내면 허브가 SSH로 Linux 서버에 전달합니다. 별도 공개 포트나 Ollama가 필요하지 않습니다. 서버는 소유자 전용 유닉스 소켓을 사용합니다.

## 준비

- 허브에서 `remote-gpu` 플러그인을 켜고 SSH 서버를 등록합니다. `ccd gpu`에서 원격 실행이 가능한 GPU 키를 확인합니다. 비밀번호를 쓰면 허브 PC에서 연결합니다.
- 서버에 Python 3.11 또는 3.12의 `python3`, `venv`, NVIDIA GPU와 CUDA 12.8 호환 드라이버가 필요합니다. [PyTorch 2.8 설치 기준](https://pytorch.org/get-started/previous-versions/)을 확인하세요. 첫 설치 시 PyPI, PyTorch, Hugging Face에 접속할 수 있어야 합니다.
- 서버 계정이 쓸 수 있는 **비어 있는 전용 폴더**를 정합니다. 절대 경로에 영문, 숫자, 마침표, 하이픈, 밑줄을 사용합니다. 심볼릭 링크나 다른 프로젝트 폴더는 피하세요. 예시 경로는 실제 환경에 맞게 바꿉니다.

## 앱에서 설치

1. **내 앱 → Signal HUD → 설정**에서 GPU 키 `gpu-lab:0`, 서버 폴더 `/srv/signal-hud`, 모델 `buzz`를 실제 값으로 저장합니다.
2. **GPU 서버 설치 · 모델 다운로드**를 실행합니다. 앱은 SSH로 워커 소스와 [모델 목록](models.json)만 전달합니다. 서버에서 `.venv`와 캐시를 만들고 선택한 모델만 다운로드합니다. 설치 로그에 **GPU 연결 완료**가 표시될 때까지 기다립니다.
3. 웹 화면을 새로고침하고 음성 인식에서 서버 이름이 붙은 모델을 선택합니다. 자동은 첫 모델을 쓰고 실패하면 설치된 로컬 모델을 시도합니다. 지정한 GPU 모델은 실패 시 다른 모델로 바꾸지 않습니다.
4. 마이크로 짧은 한국어 문장을 말하고 인식 결과와 허브의 GPU 대기열을 확인합니다. 첫 요청에 8 GiB VRAM과 10 GiB RAM을 요청합니다. 동시 모델은 하나이며 150초 동안 요청이 없으면 종료합니다. 대기가 길어지면 작업이 준비된 뒤 다시 말하세요.

## 모델을 바꾸려면

| 입력값 | 설치 위치 | 원본 |
| --- | --- | --- |
| `buzz` | `buzz-ko/` | [BuzzASR 한국어](https://huggingface.co/BuzzASR/korean) |
| `cohere` | `cohere2/` | [Cohere Transcribe 2](https://huggingface.co/CohereLabs/cohere-transcribe-2.0) |
| `qwen` | `qwen3-asr-1.7b/` | [Qwen3-ASR 한국어와 한영 자동](https://huggingface.co/Qwen/Qwen3-ASR-1.7B) |
| `univa` | `univa-ko/` | [TeamUNIVA 한국어](https://huggingface.co/TeamUNIVA/qwen3_asr_1.7b_ko) |

`buzz,cohere,qwen,univa`처럼 쉼표로 구분합니다. 선택한 목록을 바꾼 뒤 같은 설치 작업을 실행합니다. 이미 검증된 가중치는 재사용하며 목록에서 뺀 모델의 파일도 지우지 않습니다. Cohere는 별도 `cohere-lib/`에 Transformers를 설치합니다. [음성 인식 비교](RESULTS.md)와 각 원본 모델의 사용 조건을 확인하세요.

## 서버에서 직접 준비하는 경우

릴리스의 `baekdu/` 내용을 서버의 전용 폴더로 복사하고 그 폴더에서 실행합니다. 허브 앱과 같은 버전의 코드를 사용하세요.

```bash
python3 -B setup_gpu.py buzz cohere
```

허브에서 세 설정을 저장하고 **기존 GPU 서버 점검 후 연결**을 실행합니다. 이 작업은 서버 파일과 선택한 모델의 존재를 확인하고 허브 PC에 연결 정보를 저장합니다. 서버 파일을 덮어쓰지 않습니다. 실제 추론은 허브 큐가 자동으로 시작합니다.

## 문제 해결

- `occupied`는 기존 파일이 있는 폴더입니다. 수동 설치한 경우 연결 기능을 사용하고, 새 설치라면 빈 폴더를 선택하세요.
- `busy`이면 실행 중인 워커가 스스로 종료된 뒤 설치하세요.
- `setup`이면 전용 폴더에서 위 명령으로 패키지, 네트워크, 용량 오류를 확인하세요.
- `model` 또는 `runtime`이면 모델 목록과 폴더를 대조합니다. 연결만 끊으려면 허브 PC의 해당 포트 설정 폴더에서 `gpu.json`을 백업한 뒤 옮기고 새로고침하세요. 앱 제거 시에도 원격 폴더는 유지됩니다.
