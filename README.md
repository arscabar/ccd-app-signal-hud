# Signal HUD

[Agent CLI Hub](https://github.com/JaekunE2/agent-cli-hub)에 설치하는 음성 작업 비서입니다. PC와 모바일에서 하나의 HUD 대화를 공유합니다. 대화 목록에 전용 터미널을 만들지 않고, 사용자가 맡긴 일만 허브 작업 세션으로 보냅니다.

![PC에서 음성 인식 모델을 선택하고 허브에 작업을 맡기는 예시](screenshots/desktop.png)

## 1. 허브에 설치하기

Windows 허브 PC에 Node.js 24, Python 3.12, Agent CLI Hub와 `web-apps` 플러그인을 준비합니다. 기본 대화에는 허브에서 로그인한 Codex CLI가 필요합니다. 모델 사용량은 해당 계정에 귀속됩니다.

1. **허브 → 앱 → 앱 스토어**에서 **Signal HUD**를 검색합니다. 직접 설치할 때는 아래 저장소 주소를 사용합니다.
2. 앱 포트는 기본 `4796`입니다. 이미 사용 중이면 빈 포트를 지정합니다. GPU를 쓰지 않으면 나머지 설정은 비워 둬도 됩니다.
3. **내 앱 → Signal HUD → 시작 → 웹 화면**을 엽니다. 첫 설치 후 **대화 모델 목록 갱신**을 실행하면 허브에 등록한 CLI 선택지가 나타납니다.
4. **설정 → HUD 전용 기본 세션**에서 CLI, 모델, 추론 성능, 모드를 선택합니다. 지원하는 계정에서는 GPT-6.3 Astra · Low · Fast 조합을 사용할 수 있습니다.

```powershell
ccd apps info https://github.com/arscabar/ccd-app-signal-hud
ccd apps install https://github.com/arscabar/ccd-app-signal-hud
```

## 2. 음성 인식 위치 선택하기

| 원하는 방식 | 준비할 일 |
| --- | --- |
| 허브 PC의 CPU | **음성 인식 → 모델 선택 → 허브 PC에 설치**를 누릅니다. [로컬 모델 안내](voice/README.md) |
| 다른 Linux GPU 서버 | 허브에 원격 GPU를 등록한 뒤 아래 설정을 저장하고 **GPU 서버 설치 · 모델 다운로드**를 실행합니다. [설치·확인·변경 방법](baekdu/README.md) |
| 별도 API 또는 CLI | 허브 PC에서 [공급자를 등록](PROVIDERS.md)합니다. |
| 파형만 표시 | 브라우저에서 마이크 세기만 표시합니다. |

**원격 GPU 설정 예시**

| 앱 설정 | 예시 |
| --- | --- |
| 원격 GPU 키 | `gpu-lab:0` |
| Linux 서버 전용 폴더 | `/srv/signal-hud` |
| 서버에 설치할 음성 모델 | `buzz,cohere` |

설치 도구가 허브의 SSH 연결로 서버 코드를 전송하고 GPU 서버에서 선택한 가중치를 받습니다. 모델, 계정, 음성 파일은 Git과 릴리스 ZIP에 없습니다. 이미 준비한 서버는 **기존 GPU 서버 점검 후 연결**을 실행하세요. 연결 후 화면을 새로고침합니다.

## 3. 말로 작업하기

- **“오늘 회의 준비물 정리해서 파일로 줘.”** HUD가 직접 정리하고 내려받기 버튼을 표시합니다.
- **“지난번에 기획안 보던 세션에서 이어서 검토해 줘.”** 세션과 기록을 찾아 전달할 내용을 보여 줍니다. **작업 전송**으로 승인합니다.
- **“그건 별도 세션에 맡기고 지금은 다른 일을 하자.”** 새 작업의 결과가 오면 같은 HUD에 표시됩니다. 공개 질문은 HUD에서 답할 수 있습니다.

모바일 Chrome·Edge PWA에서는 인증된 HTTPS 허브를 통해 열고 마이크를 허용합니다. 캐릭터를 눌러 시작하고 **듣기 종료**로 마칩니다. 다른 세션에 전달하거나 앱·일정을 변경할 때는 음성 또는 버튼으로 확인합니다. 주변 소리도 인식할 수 있으므로 공용 공간에서는 호출어를 권장합니다.

**꾸미기**에서 상태별 캐릭터, 파형, 이미지, 효과음 등을 바꿉니다. 음성 합성은 사용하지 않습니다. [모바일 화면](screenshots/mobile.png) · [말끝 감지 설치](voice/TURN.md) · [대화·승인·개인정보](DIALOGUE.md)

## 운영과 개발

허브 PC의 `~/.signal-hud/<포트>/`에 대화, 결과물, 테마, 공급자와 GPU 연결 설정이 저장됩니다. 같은 허브에 접근할 수 있는 사용자가 대화를 공유합니다. 배포 ZIP은 [릴리스](https://github.com/arscabar/ccd-app-signal-hud/releases/latest)에서 받습니다. [변경 기록](CHANGELOG.md)

소스 실행은 `HUB_DIR`을 허브의 `ccd.js`가 있는 폴더로 지정하고 `node launch.cjs`를 실행합니다. 테스트는 앱 폴더에서 `node --test`로 실행합니다.
