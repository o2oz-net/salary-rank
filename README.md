# 연봉 등수

내 연봉을 익명으로 넣으면 같은 조건에서 상위 몇 %인지 알려주는 앱인토스 미니앱입니다.

## 실행

```bash
npm install
npm run dev:all
```

- 화면: Vite 개발 서버
- 익명 집계 API: `http://127.0.0.1:8788`

## 확인

```bash
npm test
npm run build:web
npm run lint
```

전체 설계는 [docs/DESIGN.md](docs/DESIGN.md)에, 출시 등록 문구는 [store-assets/listing.md](store-assets/listing.md)에 정리했습니다.

광고를 노출하려면 앱인토스 콘솔의 광고 그룹 ID를 `.env`에 넣습니다.

```bash
VITE_AD_GROUP_BANNER=
VITE_AD_GROUP_INTERSTITIAL=
```

ID가 비어 있으면 광고를 요청하지 않습니다.
