        'use strict';

        const SERVER_URL = 'https://server.remotevm.ir';

        const SIGNALING_URL = 'wss://vdo-signaling-relay-v2.hucanna-shop.workers.dev/ws';
        const SERVER_ORIGIN = new URL(SERVER_URL).origin;
        let callInfo = {};
        let userInfo = {};
        let localStream = null;
        let callStartTime = null;
        let timerInterval = null;
        let iframeLoadTimeout = null;
        let callAttemptId = 0;
        let callRequestInProgress = false;
        let hostFramePreloadState = 'idle';
        let hostFramePreloadUrl = '';
        let hostFramePreloadTimeout = null;
        let hostFrameSignalingTimeout = null;
        let callConnectionTimeout = null;
        let activeCallRole = 'idle';
        let callFrameDocumentLoaded = false;
        let callFrameRoomReady = false;
        const MAX_ROOMS = 10;

        function buildCallUrl(params) {
            const url = new URL('/', SERVER_URL);
            url.searchParams.set('wss', SIGNALING_URL);
            params.forEach(param => {
                const separator = param.indexOf('=');
                const key = separator === -1 ? param : param.slice(0, separator);
                // The signaling relay is configured through wss; never emit the legacy proxy parameter.
                if (key.toLowerCase() === 'proxy') return;
                if (separator === -1) url.searchParams.set(key, '');
                else url.searchParams.set(key, param.slice(separator + 1));
            });
            return url.toString();
        }

        function readStoredJson(key, fallbackValue) {
            try {
                const rawValue = localStorage.getItem(key);
                if (!rawValue) return fallbackValue;
                const parsedValue = JSON.parse(rawValue);
                return parsedValue === null ? fallbackValue : parsedValue;
            } catch (error) {
                console.warn(`Discarding invalid local storage value: ${key}`, error);
                try { localStorage.removeItem(key); } catch (storageError) {
                    console.warn('Unable to remove invalid local storage value:', storageError);
                }
                return fallbackValue;
            }
        }

        function clearIframeLoadTimeout() {
            if (iframeLoadTimeout !== null) {
                window.clearTimeout(iframeLoadTimeout);
                iframeLoadTimeout = null;
            }
        }

        function clearConnectionTimeouts() {
            if (callConnectionTimeout !== null) {
                window.clearTimeout(callConnectionTimeout);
                callConnectionTimeout = null;
            }
            if (hostFrameSignalingTimeout !== null) {
                window.clearTimeout(hostFrameSignalingTimeout);
                hostFrameSignalingTimeout = null;
            }
            if (hostFramePreloadTimeout !== null) {
                window.clearTimeout(hostFramePreloadTimeout);
                hostFramePreloadTimeout = null;
            }
        }

        function setLoadingMessage(message) {
            const loadingText = document.getElementById('loadingText');
            if (loadingText) loadingText.textContent = message;
        }

        function setHostPreloadStatus(state, message) {
            const status = document.getElementById('hostPreloadStatus');
            if (!status) return;
            status.className = 'host-preload-status ' + state;
            status.setAttribute('role', 'status');
            status.setAttribute('aria-live', 'polite');
            status.textContent = message;
        }

        function markHostFrameReady() {
            if (activeCallRole !== 'host-preload' || hostFramePreloadState !== 'loading') return;
            if (hostFramePreloadTimeout !== null) {
                window.clearTimeout(hostFramePreloadTimeout);
                hostFramePreloadTimeout = null;
            }
            if (hostFrameSignalingTimeout !== null) {
                window.clearTimeout(hostFrameSignalingTimeout);
                hostFrameSignalingTimeout = null;
            }
            hostFramePreloadState = 'ready';
            callFrameRoomReady = true;
            const enterButton = document.getElementById('enterCallBtn');
            if (enterButton) {
                enterButton.disabled = false;
                enterButton.setAttribute('aria-disabled', 'false');
            }
            setHostPreloadStatus('is-ready', 'اتصال میزبان به اتاق تأیید شد؛ اکنون می‌توانید وارد تماس شوید.');
        }

        function completeGuestRoomJoin(message) {
            if (activeCallRole !== 'guest' || !callRequestInProgress || callFrameRoomReady) return;
            callFrameRoomReady = true;
            if (callConnectionTimeout !== null) {
                window.clearTimeout(callConnectionTimeout);
                callConnectionTimeout = null;
            }
            const loadingOverlay = document.getElementById('loadingOverlay');
            if (loadingOverlay) loadingOverlay.classList.remove('active');
            callRequestInProgress = false;
            setLoadingMessage(message);
            startCallTimer();
            showToast(message, 'success');
        }

        function handleCallFrameMessage(event) {
            const iframe = document.getElementById('mainVideoFrame');
            if (!iframe || event.origin !== SERVER_ORIGIN || event.source !== iframe.contentWindow) return;
            const data = event.data;
            if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.action !== 'string') return;

            switch (data.action) {
                case 'joining-room':
                    if (activeCallRole === 'guest') {
                        setLoadingMessage('درخواست ورود به اتاق ارسال شد؛ در انتظار میزبان و آماده‌سازی رسانه…');
                        completeGuestRoomJoin('درخواست ورود به اتاق ثبت شد؛ در انتظار میزبان و آماده‌سازی رسانه هستید.');
                    }
                    break;
                case 'director-connected':
                    if (activeCallRole === 'host-preload') {
                        markHostFrameReady();
                    } else if (activeCallRole === 'guest') {
                        completeGuestRoomJoin('اتصال میزبان به اتاق تأیید شد؛ آماده‌سازی رسانه در سرویس تماس ادامه دارد.');
                    }
                    break;
                case 'guest-connected':
                    if (activeCallRole === 'host-active' && data.streamID) {
                        showToast('یک شرکت‌کننده به اتاق پیوست.', 'success');
                    }
                    break;
                default:
                    break;
            }
        }

        function loadCallFrame(iframe, callUrl, loadingOverlay) {
            clearIframeLoadTimeout();
            clearConnectionTimeouts();
            const attemptId = ++callAttemptId;
            let documentLoaded = false;
            activeCallRole = 'guest';
            callFrameDocumentLoaded = false;
            callFrameRoomReady = false;

            iframe.onload = () => {
                if (documentLoaded || attemptId !== callAttemptId || !iframe.isConnected) return;
                documentLoaded = true;
                callFrameDocumentLoaded = true;
                clearIframeLoadTimeout();
                setLoadingMessage('صفحه تماس بارگذاری شد؛ در حال برقراری ارتباط با اتاق از طریق سرور سیگنالینگ…');
                callConnectionTimeout = window.setTimeout(() => {
                    if (attemptId !== callAttemptId || callFrameRoomReady) return;
                    handleCallLoadFailure('صفحه تماس بارگذاری شد، اما پاسخ ورود به اتاق دریافت نشد. دسترسی شبکه به سرور تماس و نشانی WSS را بررسی کنید و دوباره تلاش کنید.', loadingOverlay);
                }, 35000);
            };

            iframe.onerror = () => {
                if (attemptId !== callAttemptId) return;
                handleCallLoadFailure('بارگذاری صفحه تماس ناموفق بود. اتصال اینترنت یا دسترسی به سرور را بررسی کنید.', loadingOverlay);
            };

            iframeLoadTimeout = window.setTimeout(() => {
                if (attemptId !== callAttemptId || documentLoaded) return;
                handleCallLoadFailure('بارگذاری صفحه تماس بیش از حد طول کشید. دسترسی به سرور RemoteVM را بررسی کنید و دوباره تلاش کنید.', loadingOverlay);
            }, 45000);
            iframe.src = callUrl;
        }

        window.addEventListener('message', handleCallFrameMessage);

        document.addEventListener('DOMContentLoaded', () => {        document.addEventListener('DOMContentLoaded', () => {
            resetUI();
            loadStoredData();
            initializeEventListeners();
            populatePreviousRooms();
        });

        function initializeEventListeners() {
            document.addEventListener('keydown', handleKeyboardShortcuts);
            window.addEventListener('beforeunload', handleBeforeUnload);
        }

        function resetUI() {
            try {
                const callHeader = document.getElementById('callHeader');
                const callInfo = document.getElementById('callInfo');
                const leaveCallBtn = document.getElementById('leaveCallBtn');
                const copyRoomLinkBtn = document.getElementById('copyRoomLinkBtn');
                const loginScreen = document.getElementById('loginScreen');
                const callContainer = document.getElementById('callContainer');
                const actionSelection = document.getElementById('actionSelection');
                const successMessage = document.getElementById('successMessage');
                const formSections = document.querySelectorAll('.form-section');

                if (!callHeader || !callInfo || !leaveCallBtn || !copyRoomLinkBtn || !loginScreen || !callContainer || !actionSelection || !successMessage) {
                    console.error('Required DOM elements not found in resetUI');
                    return;
                }

                callHeader.style.display = 'flex';
                callInfo.style.display = 'none';
                leaveCallBtn.classList.remove('active');
                copyRoomLinkBtn.style.display = 'none';
                loginScreen.style.display = 'flex';
                callContainer.classList.remove('active');
                actionSelection.style.display = 'block';
                successMessage.style.display = 'none';
                formSections.forEach(section => section.classList.remove('active'));

                // Reset form inputs
                document.querySelectorAll('.form-input').forEach(input => {
                    input.value = '';
                    input.classList.remove('error');
                    const errorMessage = document.getElementById(`${input.id}Error`);
                    if (errorMessage) errorMessage.classList.remove('active');
                });

                // Reset timer display
                const callTimer = document.getElementById('callTimer');
                if (callTimer) callTimer.textContent = '00:00:00';

                // Reset iframe
                resetVideoFrame();
            } catch (error) {
                console.error('Error in resetUI:', error);
                showToast('خطا در بازنشانی رابط کاربری', 'error');
            }
        }

        function loadStoredData() {
            try {
                const storedCallInfo = readStoredJson('callInfo', {});
                const storedUserInfo = readStoredJson('userInfo', {});
                const legacyRooms = readStoredJson('previousRooms', []);
                callInfo = {
                    roomId: typeof storedCallInfo.roomId === 'string' ? storedCallInfo.roomId : '',
                    miniPreview: Boolean(storedCallInfo.miniPreview)
                };
                userInfo = { name: typeof storedUserInfo.name === 'string' ? storedUserInfo.name : '' };
                const safeRooms = Array.isArray(legacyRooms)
                    ? legacyRooms
                        .filter(room => room && /^[a-zA-Z0-9]{6,20}$/.test(room.roomId || '') && /^[a-zA-Z0-9]+$/.test(room.name || ''))
                        .slice(0, MAX_ROOMS)
                        .map(room => ({ roomId: room.roomId, name: room.name, timestamp: Number(room.timestamp) || 0 }))
                    : [];
                localStorage.setItem('callInfo', JSON.stringify(callInfo));
                localStorage.setItem('userInfo', JSON.stringify(userInfo));
                localStorage.setItem('previousRooms', JSON.stringify(safeRooms));
                const userNameInput = document.getElementById('userName');
                const joinUserNameInput = document.getElementById('joinUserName');
                const roomIdInput = document.getElementById('roomId');
                const joinRoomIdInput = document.getElementById('joinRoomId');
                const miniPreviewCreate = document.getElementById('miniPreviewCreate');
                const miniPreviewJoin = document.getElementById('miniPreviewJoin');
                if (userNameInput) userNameInput.value = userInfo.name;
                if (joinUserNameInput) joinUserNameInput.value = userInfo.name;
                if (roomIdInput) roomIdInput.value = callInfo.roomId;
                if (joinRoomIdInput) joinRoomIdInput.value = callInfo.roomId;
                if (miniPreviewCreate) miniPreviewCreate.checked = callInfo.miniPreview;
                if (miniPreviewJoin) miniPreviewJoin.checked = callInfo.miniPreview;
                ['roomPassword', 'joinRoomPassword'].forEach(id => {
                    const input = document.getElementById(id);
                    if (input) input.value = '';
                });
            } catch (error) {
                console.error('Error in loadStoredData:', error);
                showToast('خطا در بارگذاری داده‌های ذخیره‌شده', 'error');
            }
        }

        function saveToLocalStorage() {
            try {
                const miniPreviewCreate = document.getElementById('miniPreviewCreate');
                const miniPreviewJoin = document.getElementById('miniPreviewJoin');
                callInfo.miniPreview = Boolean((miniPreviewCreate && miniPreviewCreate.checked) || (miniPreviewJoin && miniPreviewJoin.checked));
                localStorage.setItem('callInfo', JSON.stringify({ roomId: callInfo.roomId || '', miniPreview: Boolean(callInfo.miniPreview) }));
                localStorage.setItem('userInfo', JSON.stringify({ name: userInfo.name || '' }));
                const storedRooms = readStoredJson('previousRooms', []);
                const safeRooms = (Array.isArray(storedRooms) ? storedRooms : [])
                    .filter(room => room && room.roomId !== callInfo.roomId)
                    .filter(room => /^[a-zA-Z0-9]{6,20}$/.test(room.roomId || '') && /^[a-zA-Z0-9]+$/.test(room.name || ''))
                    .map(room => ({ roomId: room.roomId, name: room.name, timestamp: Number(room.timestamp) || 0 }));
                safeRooms.unshift({ roomId: callInfo.roomId, name: userInfo.name, timestamp: Date.now() });
                localStorage.setItem('previousRooms', JSON.stringify(safeRooms.slice(0, MAX_ROOMS)));
                populatePreviousRooms();
            } catch (error) {
                console.error('Error in saveToLocalStorage:', error);
                showToast('خطا در ذخیره‌سازی داده‌ها', 'error');
            }
        }

        function populatePreviousRooms() {
            try {
                const createContainer = document.getElementById('previousCreateRooms');
                const joinContainer = document.getElementById('previousJoinRooms');
                if (!createContainer || !joinContainer) {
                    console.error('Previous rooms containers not found');
                    return;
                }
                createContainer.innerHTML = '';
                joinContainer.innerHTML = '';
                const storedRooms = readStoredJson('previousRooms', []);
                storedRooms.forEach(room => {
                    if (!room.roomId || !room.name) return; // Skip invalid entries
                    const createDiv = document.createElement('div');
                    createDiv.className = 'previous-room';
                    createDiv.textContent = `${room.roomId} (ساخته‌شده توسط ${room.name})`;
                    createDiv.onclick = () => {
                        const userNameInput = document.getElementById('userName');
                        const roomIdInput = document.getElementById('roomId');
                        if (userNameInput) userNameInput.value = room.name || '';
                        if (roomIdInput) roomIdInput.value = room.roomId || '';
                    };
                    createContainer.appendChild(createDiv);

                    const joinDiv = document.createElement('div');
                    joinDiv.className = 'previous-room';
                    joinDiv.textContent = `${room.roomId} (کاربر: ${room.name})`;
                    joinDiv.onclick = () => {
                        const joinUserNameInput = document.getElementById('joinUserName');
                        const joinRoomIdInput = document.getElementById('joinRoomId');
                        if (joinUserNameInput) joinUserNameInput.value = room.name || '';
                        if (joinRoomIdInput) joinRoomIdInput.value = room.roomId || '';
                    };
                    joinContainer.appendChild(joinDiv);
                });
            } catch (error) {
                console.error('Error in populatePreviousRooms:', error);
                showToast('خطا در بارگذاری اتاق‌های قبلی', 'error');
            }
        }

        function toggleAccordion(id) {
            const content = document.getElementById(id);
            const header = content && content.previousElementSibling;
            if (content && header) {
                content.classList.toggle('active');
                header.classList.toggle('active');
            } else {
                console.error(`Accordion element not found: ${id}`);
            }
        }

        function togglePasswordVisibility(inputId, toggleId) {
            const input = document.getElementById(inputId);
            const toggle = document.getElementById(toggleId);
            if (input && toggle) {
                if (input.type === 'password') {
                    input.type = 'text';
                    toggle.classList.remove('fa-eye');
                    toggle.classList.add('fa-eye-slash');
                } else {
                    input.type = 'password';
                    toggle.classList.remove('fa-eye-slash');
                    toggle.classList.add('fa-eye');
                }
            } else {
                console.error(`Password input or toggle not found: ${inputId}, ${toggleId}`);
            }
        }

        function restrictInput(input) {
            if (!input) return;
            const value = input.value;
            const regex = /^[a-zA-Z0-9]*$/;
            const errorMessage = document.getElementById(`${input.id}Error`);
            if (!regex.test(value)) {
                input.value = value.replace(/[^a-zA-Z0-9]/g, '');
                if (errorMessage) {
                    errorMessage.classList.add('active');
                    setTimeout(() => errorMessage.classList.remove('active'), 3000);
                }
            } else {
                if (errorMessage) errorMessage.classList.remove('active');
            }
        }

        function selectAction(action) {
            try {
                const actionSelection = document.getElementById('actionSelection');
                const createCallForm = document.getElementById('createCallForm');
                if (!actionSelection || !createCallForm) {
                    console.error('Action selection or create call form not found');
                    return;
                }
                actionSelection.style.display = 'none';
                if (action === 'create') {
                    createCallForm.classList.add('active');
                    generateRoomId();
                } else {
                    const joinCallForm = document.getElementById('joinCallForm');
                    if (joinCallForm) joinCallForm.classList.add('active');
                }
            } catch (error) {
                console.error('Error in selectAction:', error);
                showToast('خطا در انتخاب عملیات', 'error');
            }
        }

        function generateRoomId() {
            try {
                const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
                const randomBytes = new Uint8Array(8);
                if (!window.crypto || typeof window.crypto.getRandomValues !== 'function') throw new Error('Secure random number generation is unavailable');
                window.crypto.getRandomValues(randomBytes);
                const roomId = 'call' + Array.from(randomBytes, value => chars[value % chars.length]).join('');
                const roomIdInput = document.getElementById('roomId');
                if (roomIdInput) roomIdInput.value = roomId;
            } catch (error) {
                console.error('Error in generateRoomId:', error);
                showToast('خطا در تولید شناسه اتاق', 'error');
            }
        }

        function backToActionSelection() {
            try {
                const formSections = document.querySelectorAll('.form-section');
                const successMessage = document.getElementById('successMessage');
                const actionSelection = document.getElementById('actionSelection');
                if (!formSections || !successMessage || !actionSelection) {
                    console.error('Required DOM elements not found in backToActionSelection');
                    return;
                }
                formSections.forEach(section => section.classList.remove('active'));
                successMessage.style.display = 'none';
                actionSelection.style.display = 'block';
                // Clear form inputs
                document.querySelectorAll('.form-input').forEach(input => {
                    input.value = '';
                    input.classList.remove('error');
                    const errorMessage = document.getElementById(`${input.id}Error`);
                    if (errorMessage) errorMessage.classList.remove('active');
                });
            } catch (error) {
                console.error('Error in backToActionSelection:', error);
                showToast('خطا در بازگشت به انتخاب عملیات', 'error');
            }
        }

        function preloadHostCallFrame(callUrl) {
            const iframe = document.getElementById('mainVideoFrame');
            const enterButton = document.getElementById('enterCallBtn');
            if (!iframe || !enterButton || !document.getElementById('hostPreloadStatus')) {
                console.error('Host preload elements are missing');
                showToast('امکان آماده‌سازی محیط تماس وجود ندارد. صفحه را رفرش کنید.', 'error');
                return;
            }

            clearConnectionTimeouts();
            clearIframeLoadTimeout();
            const attemptId = ++callAttemptId;
            let documentLoaded = false;
            activeCallRole = 'host-preload';
            callFrameDocumentLoaded = false;
            callFrameRoomReady = false;
            hostFramePreloadState = 'loading';
            hostFramePreloadUrl = callUrl;
            enterButton.disabled = true;
            enterButton.setAttribute('aria-disabled', 'true');
            setHostPreloadStatus('is-loading', 'در حال بارگذاری محیط تماس و اتصال به سرور…');

            iframe.onload = () => {
                if (documentLoaded || attemptId !== callAttemptId || !iframe.isConnected) return;
                documentLoaded = true;
                callFrameDocumentLoaded = true;
                if (hostFramePreloadTimeout !== null) {
                    window.clearTimeout(hostFramePreloadTimeout);
                    hostFramePreloadTimeout = null;
                }
                if (hostFramePreloadState !== 'loading') return;
                setHostPreloadStatus('is-loading', 'صفحه تماس بارگذاری شد؛ در حال تأیید اتصال میزبان به اتاق…');
                hostFrameSignalingTimeout = window.setTimeout(() => {
                    if (attemptId !== callAttemptId || hostFramePreloadState !== 'loading') return;
                    failHostFramePreload(attemptId, 'صفحه تماس بارگذاری شد، اما اتصال میزبان به اتاق تأیید نشد. دسترسی شبکه به سرور سیگنالینگ WSS را بررسی کنید.');
                }, 35000);
            };

            iframe.onerror = () => {
                if (attemptId !== callAttemptId || !iframe.isConnected) return;
                failHostFramePreload(attemptId, 'بارگذاری صفحه تماس ناموفق بود. دسترسی به سرور RemoteVM را بررسی کنید.');
            };

            hostFramePreloadTimeout = window.setTimeout(() => {
                if (attemptId !== callAttemptId || documentLoaded) return;
                failHostFramePreload(attemptId, 'بارگذاری iframe بیش از حد طول کشید. اتصال به server.remotevm.ir را بررسی کنید.');
            }, 45000);

            iframe.src = callUrl;
        }

        function failHostFramePreload(attemptId, message) {
            if (attemptId !== callAttemptId) return;
            clearConnectionTimeouts();
            if (hostFramePreloadTimeout !== null) {
                window.clearTimeout(hostFramePreloadTimeout);
                hostFramePreloadTimeout = null;
            }
            callAttemptId += 1;
            activeCallRole = 'failed';
            hostFramePreloadState = 'failed';
            callFrameRoomReady = false;
            const enterButton = document.getElementById('enterCallBtn');
            if (enterButton) {
                enterButton.disabled = true;
                enterButton.setAttribute('aria-disabled', 'true');
            }
            setHostPreloadStatus('is-error', message || 'اتصال به اتاق ناموفق بود. اتصال اینترنت را بررسی کنید و دوباره تلاش کنید.');
            showToast(message || 'اتصال به اتاق ناموفق بود.', 'error');
        }

        async function createCall() {
            try {
                const userNameInput = document.getElementById('userName');
                const roomIdInput = document.getElementById('roomId');
                const roomPasswordInput = document.getElementById('roomPassword');
                const miniPreviewCreate = document.getElementById('miniPreviewCreate');
                const roomIdDisplay = document.getElementById('roomIdDisplay');
                const roomPassDisplay = document.getElementById('roomPassDisplay');
                const roomLinkDisplay = document.getElementById('roomLinkDisplay');
                const passwordDisplaySection = document.getElementById('passwordDisplaySection');
                const successMessage = document.getElementById('successMessage');

                if (!userNameInput || !roomIdInput || !roomIdDisplay || !roomPassDisplay || !roomLinkDisplay || !passwordDisplaySection || !successMessage) {
                    showToast('خطا در رابط کاربری. لطفاً صفحه را رفرش کنید.', 'error');
                    console.error('Required DOM elements not found in createCall');
                    return;
                }

                const userName = userNameInput.value.trim();
                const roomId = roomIdInput.value.trim();
                const password = roomPasswordInput ? roomPasswordInput.value.trim() : '';
                const miniPreview = miniPreviewCreate ? miniPreviewCreate.checked : false;

                if (!userName || !roomId) {
                    showToast('لطفاً همه فیلدهای اجباری را پر کنید', 'error');
                    return;
                }

                const regex = /^[a-zA-Z0-9]+$/;
                if (!regex.test(userName)) {
                    userNameInput.classList.add('error');
                    document.getElementById('userNameError').classList.add('active');
                    return;
                }
                if (!regex.test(roomId)) {
                    roomIdInput.classList.add('error');
                    document.getElementById('roomIdError').classList.add('active');
                    return;
                }
                if (password && !regex.test(password)) {
                    roomPasswordInput.classList.add('error');
                    document.getElementById('roomPasswordError').classList.add('active');
                    return;
                }

                if (!/^[a-zA-Z0-9]{6,}$/.test(roomId)) {
                    showToast('شناسه اتاق باید حداقل ۶ کاراکتر و فقط شامل حروف انگلیسی و اعداد باشد', 'error');
                    return;
                }

                callInfo = { roomId, password, miniPreview };
                userInfo = { name: userName };
                saveToLocalStorage();

                const inviteParams = [`room=${roomId}`];
                if (password) inviteParams.push(`p=${password}`);
                if (miniPreview) inviteParams.push(`minipreview`);
                const link = buildCallUrl(inviteParams);
                
                roomIdDisplay.textContent = roomId;
                roomPassDisplay.textContent = password || 'بدون رمز';
                roomLinkDisplay.textContent = link;
                passwordDisplaySection.style.display = password ? 'flex' : 'none';
                successMessage.style.display = 'block';
                showToast('اطلاعات دعوت آماده شد؛ در حال بارگذاری محیط تماس...', 'success');

                const hostParams = [`room=${roomId}`, `host`];
                if (password) hostParams.push(`p=${password}`);
                if (miniPreview) hostParams.push(`minipreview`);
                preloadHostCallFrame(buildCallUrl(hostParams));
            } catch (error) {
                console.error('Error in createCall:', error);
                showToast('خطا در ایجاد تماس. لطفاً دوباره تلاش کنید.', 'error');
            }
        }

        async function enterCall() {
            if (callRequestInProgress || hostFramePreloadState !== 'ready') return;
            callRequestInProgress = true;

            try {
                if (!callInfo.roomId || !userInfo.name) {
                    throw new Error('Missing call or user information');
                }

                const loginScreen = document.getElementById('loginScreen');
                const callContainer = document.getElementById('callContainer');
                const callInfoElement = document.getElementById('callInfo');
                const leaveCallBtn = document.getElementById('leaveCallBtn');
                const copyRoomLinkBtn = document.getElementById('copyRoomLinkBtn');
                const callNameDisplay = document.getElementById('callNameDisplay');
                const userNameDisplay = document.getElementById('userNameDisplay');
                const userInfoDisplay = document.getElementById('userInfoDisplay');
                const iframe = document.getElementById('mainVideoFrame');

                if (!loginScreen || !callContainer || !callInfoElement || !leaveCallBtn || !copyRoomLinkBtn || !callNameDisplay || !userNameDisplay || !userInfoDisplay || !iframe || !iframe.src) {
                    throw new Error('Preloaded call frame or required DOM elements are missing');
                }

                // Reuse the already loaded iframe. Media permissions remain managed by the call service.
                iframe.onload = null;
                iframe.onerror = null;
                activeCallRole = 'host-active';
                clearConnectionTimeouts();
                if (hostFramePreloadTimeout !== null) {
                    window.clearTimeout(hostFramePreloadTimeout);
                    hostFramePreloadTimeout = null;
                }

                loginScreen.style.display = 'none';
                callContainer.classList.add('active');
                callInfoElement.style.display = 'flex';
                leaveCallBtn.classList.add('active');
                copyRoomLinkBtn.style.display = 'inline-block';

                callNameDisplay.textContent = `اتاق ${callInfo.roomId}`;
                userNameDisplay.textContent = userInfo.name;
                userInfoDisplay.textContent = userInfo.name;
                updateSideMenu();

                callRequestInProgress = false;
                startCallTimer();
                showToast('محیط تماس بارگذاری شد. اتصال جلسه و مجوزهای رسانه در سرویس تماس انجام می‌شود.', 'success');
            } catch (error) {
                console.error('Error in enterCall:', error);
                callRequestInProgress = false;
                showToast('ورود به محیط تماس انجام نشد. اطلاعات اتاق حفظ شده است؛ دوباره تلاش کنید.', 'error');
            }
        }

        async function joinCall() {
            if (callRequestInProgress) return;
            const loadingOverlay = document.getElementById('loadingOverlay');
            if (!loadingOverlay) {
                console.error('Loading overlay not found');
                return;
            }
            loadingOverlay.classList.add('active');

            try {
                const userNameInput = document.getElementById('joinUserName');
                const roomIdInput = document.getElementById('joinRoomId');
                const roomPasswordInput = document.getElementById('joinRoomPassword');
                if (!userNameInput || !roomIdInput) {
                    throw new Error('Required input elements not found');
                }

                const userName = userNameInput.value.trim();
                const roomId = roomIdInput.value.trim();
                const password = roomPasswordInput ? roomPasswordInput.value.trim() : '';
                const miniPreview = document.getElementById('miniPreviewJoin') ? document.getElementById('miniPreviewJoin').checked : false;

                if (!userName || !roomId) {
                    loadingOverlay.classList.remove('active');
                    showToast('لطفاً همه فیلدهای اجباری را پر کنید', 'error');
                    return;
                }

                const regex = /^[a-zA-Z0-9]+$/;
                if (!regex.test(userName)) {
                    userNameInput.classList.add('error');
                    document.getElementById('joinUserNameError').classList.add('active');
                    loadingOverlay.classList.remove('active');
                    return;
                }
                if (!regex.test(roomId)) {
                    roomIdInput.classList.add('error');
                    document.getElementById('joinRoomIdError').classList.add('active');
                    loadingOverlay.classList.remove('active');
                    return;
                }
                if (password && !regex.test(password)) {
                    roomPasswordInput.classList.add('error');
                    document.getElementById('joinRoomPasswordError').classList.add('active');
                    loadingOverlay.classList.remove('active');
                    return;
                }

                callRequestInProgress = true;
                // Do not request camera/microphone access in the parent page.
                // Load the room first so the embedded call service can present its
                // own permission prompt and device-selection experience.
                callInfo = { roomId, password, miniPreview };
                userInfo = { name: userName };
                saveToLocalStorage();

                const loginScreen = document.getElementById('loginScreen');
                const callContainer = document.getElementById('callContainer');
                const callInfoElement = document.getElementById('callInfo');
                const leaveCallBtn = document.getElementById('leaveCallBtn');
                const copyRoomLinkBtn = document.getElementById('copyRoomLinkBtn');
                const callNameDisplay = document.getElementById('callNameDisplay');
                const userNameDisplay = document.getElementById('userNameDisplay');
                const userInfoDisplay = document.getElementById('userInfoDisplay');

                if (!loginScreen || !callContainer || !callInfoElement || !leaveCallBtn || !copyRoomLinkBtn || !callNameDisplay || !userNameDisplay || !userInfoDisplay) {
                    throw new Error('Required DOM elements not found');
                }

                loginScreen.style.display = 'none';
                callContainer.classList.add('active');
                callInfoElement.style.display = 'flex';
                leaveCallBtn.classList.add('active');
                copyRoomLinkBtn.style.display = 'inline-block';

                callNameDisplay.textContent = `اتاق ${callInfo.roomId}`;
                userNameDisplay.textContent = userInfo.name;
                userInfoDisplay.textContent = userInfo.name;
                updateSideMenu();

                resetVideoFrame();
                const linkParams = [`room=${callInfo.roomId}`];
                if (callInfo.password) linkParams.push(`p=${callInfo.password}`);
                if (callInfo.miniPreview) linkParams.push(`minipreview`);
                const callUrl = buildCallUrl(linkParams);
                const iframe = document.getElementById('mainVideoFrame');
                if (!iframe) throw new Error('Video iframe not found');

                loadCallFrame(iframe, callUrl, loadingOverlay);
            } catch (error) {
                console.error('Error in joinCall:', error);
                callRequestInProgress = false;
                loadingOverlay.classList.remove('active');
                showToast('ورود به تماس انجام نشد. اطلاعات اتاق حفظ شده است؛ پس از بررسی مجوزها و اتصال دوباره تلاش کنید.', 'error');
                restoreLoginAfterCallFailure();
            }
        }

        function restoreLoginAfterCallFailure() {
            callRequestInProgress = false;
            clearIframeLoadTimeout();
            clearConnectionTimeouts();
            activeCallRole = 'idle';
            callFrameDocumentLoaded = false;
            callFrameRoomReady = false;
            const loadingOverlay = document.getElementById('loadingOverlay');
            const loginScreen = document.getElementById('loginScreen');
            const callContainer = document.getElementById('callContainer');
            const callInfoElement = document.getElementById('callInfo');
            const leaveCallBtn = document.getElementById('leaveCallBtn');
            const copyRoomLinkBtn = document.getElementById('copyRoomLinkBtn');

            if (loadingOverlay) loadingOverlay.classList.remove('active');
            if (loginScreen) loginScreen.style.display = 'flex';
            if (callContainer) callContainer.classList.remove('active');
            if (callInfoElement) callInfoElement.style.display = 'none';
            if (leaveCallBtn) leaveCallBtn.classList.remove('active');
            if (copyRoomLinkBtn) copyRoomLinkBtn.style.display = 'none';

            if (timerInterval) {
                clearInterval(timerInterval);
                timerInterval = null;
            }
            callStartTime = null;

            if (localStream) {
                localStream.getTracks().forEach(track => track.stop());
                localStream = null;
            }
            resetVideoFrame();
        }

        function handleCallLoadFailure(message, loadingOverlay) {
            console.error('Call iframe failed to load:', message);
            if (loadingOverlay) loadingOverlay.classList.remove('active');
            restoreLoginAfterCallFailure();
            showToast(message, 'error');
        }

        function resetVideoFrame() {
            try {
                clearIframeLoadTimeout();
                clearConnectionTimeouts();
                activeCallRole = 'idle';
                callFrameDocumentLoaded = false;
                callFrameRoomReady = false;
                hostFramePreloadState = 'idle';
                callAttemptId += 1;
                const videoContainer = document.getElementById('videoContainer');
                if (!videoContainer) {
                    console.error('Video container not found');
                    return;
                }
                const oldIframe = document.getElementById('mainVideoFrame');
                if (oldIframe) {
                    oldIframe.src = '';
                    oldIframe.remove();
                }
                const newIframe = document.createElement('iframe');
                newIframe.id = 'mainVideoFrame';
                newIframe.className = 'video-iframe';
                newIframe.title = 'محیط تماس تصویری RemoteVM';
                newIframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
                newIframe.setAttribute('allow', 'camera *; microphone *; display-capture *; fullscreen *; autoplay;');
                newIframe.setAttribute('loading', 'eager');
                newIframe.setAttribute('allowfullscreen', '');
                videoContainer.appendChild(newIframe);
            } catch (error) {
                console.error('Error in resetVideoFrame:', error);
                showToast('خطا در بازنشانی ویدئو', 'error');
            }
        }

        function leaveCall() {
            const callContainer = document.getElementById('callContainer');
            if (!callContainer || !callContainer.classList.contains('active')) {
                resetUI();
                return;
            }

            if (confirm('آیا از خروج از تماس اطمینان دارید؟')) {
                try {
                    callRequestInProgress = false;
                    clearIframeLoadTimeout();
                    callAttemptId += 1;
                    // Stop timer
                    if (timerInterval) {
                        clearInterval(timerInterval);
                        timerInterval = null;
                    }
                    callStartTime = null;

                    // Stop media stream
                    if (localStream) {
                        localStream.getTracks().forEach(track => {
                            track.stop();
                            track.enabled = false;
                        });
                        localStream = null;
                    }

                    // Reset global variables
                    callInfo = {};
                    userInfo = {};

                    // Reset UI
                    resetUI();

                    showToast('شما از تماس خارج شدید', 'success');
                } catch (error) {
                    console.error('Error in leaveCall:', error);
                    showToast('خطا در خروج از تماس', 'error');
                    resetUI();
                }
            }
        }

        function showToast(message, type = 'success') {
            const toast = document.getElementById('toast');
            const toastMessage = document.getElementById('toastMessage');
            if (toast && toastMessage) {
                toastMessage.textContent = message;
                toast.style.background = type === 'error' ? 'var(--danger)' : 'var(--success)';
                toast.classList.add('show');
                setTimeout(() => toast.classList.remove('show'), 3000);
            } else {
                console.error('Toast elements not found');
            }
        }

        function handleKeyboardShortcuts(e) {
            if (e.key === 'Escape' && document.getElementById('callContainer')?.classList.contains('active')) {
                leaveCall();
            }
        }

        function handleBeforeUnload(e) {
            if (document.getElementById('callContainer')?.classList.contains('active')) {
                e.preventDefault();
                e.returnValue = 'آیا از خروج از تماس اطمینان دارید؟';
            }
        }

        function toggleSideMenu() {
            const sideMenu = document.getElementById('sideMenu');
            if (sideMenu) sideMenu.classList.toggle('active');
        }

        function updateSideMenu() {
            try {
                const menuRoomId = document.getElementById('menuRoomId');
                const menuRoomPassword = document.getElementById('menuRoomPassword');
                const menuPasswordSection = document.getElementById('menuPasswordSection');
                if (!menuRoomId || !menuRoomPassword || !menuPasswordSection) {
                    console.error('Side menu elements not found');
                    return;
                }
                menuRoomId.textContent = callInfo.roomId || '';
                menuRoomPassword.textContent = callInfo.password || '';
                menuPasswordSection.style.display = callInfo.password ? 'flex' : 'none';
            } catch (error) {
                console.error('Error in updateSideMenu:', error);
                showToast('خطا در به‌روزرسانی منوی کناری', 'error');
            }
        }

        function copyRoomLink() {
            try {
                const linkParams = [`room=${callInfo.roomId}`];
                if (callInfo.password) linkParams.push(`p=${callInfo.password}`);
                if (callInfo.miniPreview) linkParams.push(`minipreview`);
                const roomLink = buildCallUrl(linkParams);
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(roomLink)
                        .then(() => showToast('لینک تماس کپی شد!', 'success'))
                        .catch(() => fallbackCopyText(roomLink));
                } else {
                    fallbackCopyText(roomLink);
                }
            } catch (error) {
                console.error('Error in copyRoomLink:', error);
                showToast('خطا در کپی لینک تماس', 'error');
            }
        }

        function startCallTimer() {
            try {
                if (timerInterval) clearInterval(timerInterval);
                timerInterval = null;
                callStartTime = Date.now();
                timerInterval = setInterval(() => {
                    const elapsed = Math.floor((Date.now() - callStartTime) / 1000);
                    const hours = Math.floor(elapsed / 3600);
                    const minutes = Math.floor((elapsed % 3600) / 60);
                    const seconds = elapsed % 60;
                    const callTimer = document.getElementById('callTimer');
                    if (callTimer) {
                        callTimer.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
                    }
                }, 1000);
            } catch (error) {
                console.error('Error in startCallTimer:', error);
                showToast('خطا در راه‌اندازی تایمر تماس', 'error');
            }
        }

        function copyText(elementId) {
            try {
                const textElement = document.getElementById(elementId);
                if (!textElement) throw new Error(`Element ${elementId} not found`);
                const text = textElement.textContent;
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(text)
                        .then(() => showToast('متن کپی شد!', 'success'))
                        .catch(() => fallbackCopyText(text));
                } else {
                    fallbackCopyText(text);
                }
            } catch (error) {
                console.error('Error in copyText:', error);
                showToast('خطا در کپی متن', 'error');
            }
        }

        function fallbackCopyText(text) {
            try {
                const tempInput = document.createElement('input');
                tempInput.value = text;
                document.body.appendChild(tempInput);
                tempInput.select();
                document.execCommand('copy');
                document.body.removeChild(tempInput);
                showToast('متن کپی شد!', 'success');
            } catch (error) {
                console.error('Error in fallbackCopyText:', error);
                showToast('خطا در کپی متن', 'error');
            }
        }
