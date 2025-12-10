document.addEventListener('DOMContentLoaded', () => {
    const urlInput = document.getElementById('urlInput');
    const extractBtn = document.getElementById('extractBtn');
    const resultSection = document.getElementById('resultSection');
    const mainThumbnail = document.getElementById('mainThumbnail');
    const downloadChips = document.querySelectorAll('.download-chip');
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toastMsg');
    const loader = document.querySelector('.loader');
    const btnText = document.querySelector('.btn-text');

    let currentVideoId = '';

    // URL에서 Video ID 추출 함수
    function extractVideoId(url) {
        const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/;
        const match = url.match(regExp);
        return (match && match[7].length == 11) ? match[7] : false;
    }

    // 썸네일 추출 핸들러
    function handleExtraction() {
        const url = urlInput.value.trim();
        
        if (!url) {
            showToast('URL을 입력해주세요.', true);
            return;
        }

        // 로딩 상태 시작
        setLoading(true);

        // 약간의 딜레이를 주어 UX 향상 (너무 빠르면 이상함)
        setTimeout(() => {
            const videoId = extractVideoId(url);

            if (videoId) {
                currentVideoId = videoId;
                updateThumbnails(videoId);
                resultSection.classList.add('active');
                // 결과창으로 스크롤
                resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            } else {
                showToast('유효하지 않은 유튜브 URL입니다.', true);
                resultSection.classList.remove('active');
            }
            setLoading(false);
        }, 600);
    }

    // 썸네일 업데이트 및 가용성 체크
    function updateThumbnails(videoId) {
        // 기본적으로 maxresdefault 시도
        const maxResUrl = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
        
        // 이미지 로드 테스트 (404 체크)
        const tester = new Image();
        tester.onload = function() {
            // maxres가 존재함
            mainThumbnail.src = maxResUrl;
        };
        tester.onerror = function() {
            // maxres가 없으면 hqdefault로 폴백 (일부 오래된 영상은 maxres가 없음)
            mainThumbnail.src = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
        };
        tester.src = maxResUrl;
    }

    // 다운로드 버튼 핸들러
    downloadChips.forEach(chip => {
        chip.addEventListener('click', async (e) => {
            e.preventDefault();
            if (!currentVideoId) return;

            const quality = chip.dataset.quality;
            const imageUrl = `https://img.youtube.com/vi/${currentVideoId}/${quality}.jpg`;
            
            try {
                // 이미지를 fetch로 가져와서 블롭으로 변환 후 다운로드 (CORS 우회 시도)
                // 참고: 클라이언트 사이드 JS만으로는 YouTube CDN의 CORS 정책 때문에 
                // fetch -> blob 다운로드가 막힐 수 있음.
                // 이 경우 새 탭 열기로 처리하거나 백엔드 프록시가 필요함.
                // 여기서는 가장 호환성 높은 '새 탭에서 열기' + '링크 다운로드 속성' 시도.

                // 방법 1: fetch 시도
                const response = await fetch(imageUrl);
                if (!response.ok) throw new Error('Image check failed');
                const blob = await response.blob();
                const blobUrl = window.URL.createObjectURL(blob);
                
                const link = document.createElement('a');
                link.href = blobUrl;
                link.download = `youtube-thumbnail-${currentVideoId}-${quality}.jpg`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(blobUrl);
                
                showToast('다운로드가 완료되었습니다!');

            } catch (error) {
                console.log('Force download failed, opening in new tab', error);
                
                // 방법 2: 실패 시 새 탭 열기 (사용자가 직접 저장)
                // 하지만 사용자 경험을 위해 이미지 데이터가 있으면 좋음.
                // 여기서는 단순 링크 이동보다는 더 나은 UX를 위해 알림 표시.
                
                const link = document.createElement('a');
                link.href = imageUrl;
                link.target = '_blank';
                link.download = `thumbnail.jpg`; // width attribute might help
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                
                showToast('이미지가 새 탭에서 열렸습니다.');
            }
        });
    });

    // UI 유틸리티
    function setLoading(isLoading) {
        if (isLoading) {
            extractBtn.disabled = true;
            loader.style.display = 'block';
            btnText.style.display = 'none';
        } else {
            extractBtn.disabled = false;
            loader.style.display = 'none';
            btnText.style.display = 'block';
        }
    }

    function showToast(message, isError = false) {
        toastMsg.textContent = message;
        if (isError) {
            toast.classList.add('error');
        } else {
            toast.classList.remove('error');
        }
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    // 이벤트 리스너
    extractBtn.addEventListener('click', handleExtraction);
    
    urlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleExtraction();
        }
    });

    // 입력창 포커스 시 내용 전체 선택 (편의성)
    urlInput.addEventListener('focus', function() {
        this.select();
    });
});
