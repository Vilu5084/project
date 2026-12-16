# Clean My Text

충남대학교 CNU API Gateway를 사용하는 AI 텍스트 자연스러움 개선 웹 애플리케이션입니다.

## 기능

- Natural Rewrite
- AI-like Expression Cleaner
- Grammar Correction
- Text Simplifier
- Tone: Original, Academic, Casual, Professional
- 원본/수정 결과 비교
- 내 글 샘플을 참고해 문체를 유지하는 재작성 (CNU AI 사용 시)
- 서버 연결 상태 및 AI/데모 모드 표시
- 로컬 문체 신호 분석과 CNU AI의 추가 스타일 평가
- 복사하기
- 공유 메뉴 (지원 브라우저의 시스템 공유, Telegram, 이메일, 링크 복사)
- 고유 공유 링크
- MongoDB 연결 시 영구 저장, 미설정 시 메모리 저장

## 실행

```bash
npm install
cp .env.example .env
npm start
```

`CNU_API_KEY`를 설정하면 CNU API Gateway의 실제 AI 모델을 사용합니다. 설정하지 않아도 데모 수준의 로컬 개선 기능으로 앱을 사용할 수 있습니다.

CNU API 키는 충남대학교 포털의 API Gateway에서 발급한 후 `.env` 파일에 설정하세요. 기본 모델은 `claude-sonnet-5`이며, API 키를 저장소에 커밋하거나 다른 사람과 공유하지 마세요.

문체 유지 기능은 선택 사항인 글 샘플(최대 3,000자)을 CNU API Gateway 재작성 요청에 포함합니다. Clean My Text는 샘플을 저장하거나 공유 링크에 포함하지 않으며, CNU API 키가 없는 데모 모드에서는 문체를 반영할 수 없습니다.

AI 유사 문체 분석은 브라우저의 규칙 기반 검사와 사용자가 요청하는 CNU AI의 추가 평가를 제공합니다. CNU AI 평가를 실행하면 입력 텍스트가 CNU API Gateway로 전송됩니다. 두 점수 모두 문체 신호에 대한 실험적 추정치이지, AI 작성 확률이나 저자 판별 결과가 아닙니다. 사람과 AI가 쓴 글 모두에서 비슷한 표현이 나타날 수 있습니다.

환경 변수를 로드하지 않는 실행 환경에서는 시작 명령 앞에 변수를 지정할 수 있습니다.

```bash
CNU_API_KEY=your_key CNU_API_MODEL=claude-sonnet-5 npm start
```

## Render 배포

프로젝트 루트의 `render.yaml`은 Render Blueprint 배포 설정입니다.

1. 프로젝트를 GitHub 저장소에 올립니다. `.env`, `node_modules/`, `.runtime/`은 커밋하지 마세요.
2. Render에서 **New → Blueprint**를 선택하고 해당 저장소를 연결합니다.
3. 배포 시 `CNU_API_KEY`를 Render의 비밀 환경 변수로 입력합니다. API 키는 CNU API Gateway에서 새로 발급한 키를 사용하세요. 접속 비밀번호를 걸려면 `SITE_PASSWORD`도 설정하세요.
4. 배포가 완료되면 Render가 제공하는 HTTPS 주소로 접속합니다. `SITE_PASSWORD`를 설정한 경우 브라우저의 기본 비밀번호 창에 입력해야 합니다.

배포된 앱은 IP별 AI 요청(텍스트 개선 및 CNU AI 스타일 평가)을 15분당 12회로 제한합니다. 무료 Render 인스턴스는 사용하지 않을 때 잠들 수 있고, MongoDB를 설정하지 않으면 공유 결과가 서버 재시작 시 사라집니다.

## Vercel 배포

Vercel은 Express 서버와 `public/` 파일을 함께 배포합니다. 다른 사람도 HTTPS 링크로 접속할 수 있도록 공개 배포하려면:

1. 프로젝트를 GitHub 저장소에 올립니다. `.env`, `node_modules/`, `.runtime/`은 올리지 마세요.
2. Vercel에서 **Add New → Project**를 선택해 저장소를 가져옵니다.
3. 프로젝트의 **Settings → Environment Variables**에서 `CNU_API_KEY`를 추가합니다. 값은 CNU API Gateway 키이며, 저장소에 넣지 마세요. 필요하면 `CNU_API_MODEL`, `CNU_API_BASE_URL`도 추가합니다.
4. **Deploy**를 누르고 완료 후 제공되는 `*.vercel.app` 주소를 공유합니다. 공개 접속을 원하면 `SITE_PASSWORD`는 설정하지 않습니다. 이 값을 설정하면 방문자에게 비밀번호를 요구합니다.

Vercel 배포에서는 인스턴스 메모리가 영구 저장소가 아니므로, 공유 링크를 안정적으로 유지하려면 `MONGODB_URI`도 Vercel 환경 변수로 설정하세요. 공개 사이트의 텍스트 개선 및 CNU AI 스타일 평가 요청은 본인의 CNU API 사용량을 소비하므로 키와 사용량을 관리하세요.
