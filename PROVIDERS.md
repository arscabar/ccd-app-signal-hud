# 음성 인식 위치와 외부 공급자

| 선택 | 실제 처리 위치 |
| --- | --- |
| 파형만 표시 | 브라우저에서 신호만 분석합니다. |
| SenseVoice, Zipformer, Whisper Base | 허브 PC의 [로컬 CPU](voice/README.md)를 사용합니다. |
| 자동 | [연결한 GPU](baekdu/README.md)의 첫 모델을 사용합니다. 인식 실패 시 설치된 한국어 Zipformer 또는 다른 설치된 로컬 모델을 시도합니다. |
| GPU 키가 표시된 모델 | 선택한 서버에서 처리합니다. SSH 인증은 허브에 등록한 설정을 사용합니다. |
| 외부 API 또는 CLI | 아래에 등록한 주소나 실행 프로그램에 WAV를 전달합니다. |

원격 인식의 경우에도 [말끝 감지](voice/TURN.md)는 브라우저와 허브 PC에서 합니다. 대화 모델에는 인식된 텍스트를 보냅니다. 대화와 테마는 허브에서 공유하며 음성 모델은 브라우저별로 선택합니다. 작업을 맡긴 세션은 해당 세션의 모델과 권한을 유지합니다.

## 추가 공급자

허브 PC의 `~/.signal-hud/<포트>/providers.json`에서 기존 항목을 유지하고 필요한 항목만 추가하세요. 이름은 `ext-`로 시작하는 영문 소문자·숫자·하이픈을 사용합니다. 입력 경로를 추가한 후 HUD를 새로고침합니다.

```json
{
  "ext-transcribe": {
    "use":"speech","type":"api","name":"회사 음성 서버",
    "url":"https://example.invalid/v1/audio/transcriptions",
    "model":"my-asr","keyEnv":"SIGNAL_STT_KEY"
  },
  "ext-llm": {
    "use":"chat","type":"api","name":"테스트 대화",
    "url":"http://127.0.0.1:8080/v1/chat/completions","model":"my-llm"
  },
  "ext-tool": {
    "use":"speech","type":"cli","name":"음성 프로그램",
    "exe":"D:\\Apps\\speech.exe","args":["--stdin"]
  }
}
```

API는 OpenAI 호환 형식입니다. 음성은 16kHz 모노 WAV multipart의 file, model, language=ko를 받으며 text를 반환해야 합니다. 대화는 JSON messages를 받아 choices[0].message.content를 반환합니다. HTTP는 루프백에만 허용합니다. 인증이 필요하면 서버 실행 환경에 키를 두고 keyEnv에는 변수 이름만 적습니다.

CLI에는 인자를 문자열 배열로 고정하고 실행 파일의 절대 경로를 지정하세요. 음성은 WAV, 대화는 UTF-8 텍스트로 표준 입력에 전달합니다. 결과는 표준 출력에 텍스트로만 쓰세요. 이 PC에서 실행할 수 있는 프로그램이므로 신뢰하는 파일만 등록하세요. 실제 모델과 서비스 인증 정보는 배포 ZIP에 포함하지 않습니다.
