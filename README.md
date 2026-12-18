# 대학 등록금 대시보드 GitHub Pages 배포

`docs/` 폴더에 대시보드, 필터 데이터, PDF 원본과 5쪽 미리보기, MP4 영상이 들어 있습니다. 모든 링크가 이 폴더 안의 상대 경로를 사용합니다.

## 게시 방법

1. 이 패키지의 `docs/` 폴더를 GitHub 저장소의 루트에 그대로 추가합니다. 저장소에서 `docs/index.html`과 `docs/.nojekyll`이 보이는지 확인합니다.
2. 저장소의 **Settings → Pages → Build and deployment**에서 **Source**를 **Deploy from a branch**로 선택합니다. 파일을 올린 브랜치(예: `main`)와 폴더 **/docs**를 선택하고 **Save**를 누릅니다.
3. 배포가 끝나면 **Settings → Pages**에 표시되는 주소를 엽니다. 일반적인 프로젝트 저장소의 주소는 `https://계정명.github.io/저장소명/`입니다.

[GitHub Pages 게시 소스 설정 안내](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 파일 구성

| 경로 | 용도 |
| --- | --- |
| `docs/index.html` | 대시보드 시작 페이지 |
| `docs/styles.css`, `docs/app.js` | 화면 디자인, 필터, 차트와 자료 뷰어 |
| `docs/tuition-data.js` | 비교 가능한 대학교·캠퍼스 205곳의 집계용 데이터 |
| `docs/assets/` | PDF 원본과 한국어 나레이션이 담긴 MP4 영상 |
| `docs/pdf-pages/`, `docs/video-poster.webp` | PDF 페이지 미리보기와 영상 대표 이미지 |
| `docs/.nojekyll` | 준비된 정적 파일을 그대로 게시하는 설정 |

로컬에서는 `docs/index.html`을 브라우저로 직접 열어 확인할 수 있습니다.
