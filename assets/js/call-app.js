        'use strict';

        const SERVER_URL = 'https://server.online-exam.ir';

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
        let leaveCallInProgress = false;
        const MAX_ROOMS = 10;
        const MAX_ROOM_ID_LENGTH = 64;

        function buildCallUrl(params) {
            const url = new URL('/', SERVER_URL);
            params.forEach(param => {
                const separator = param.indexOf('=');
                const key = separator === -1 ? param : param.slice(0, separator);
                // Keep generated participant URLs free of proxy, signaling, and privileged-role flags.
                if (['proxy', 'wss', 'host', 'director'].includes(key.toLowerCase())) return;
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

        function loadCallFrame(iframe, callUrl, loadingOverlay) {
            clearIframeLoadTimeout();
            const attemptId = ++callAttemptId;
            let settled = false;
            iframe.onload = () => {
                if (settled || attemptId !== callAttemptId || !iframe.isConnected) return;
                settled = true;
                clearIframeLoadTimeout();
                callRequestInProgress = false;
                loadingOverlay.classList.remove('active');
                startCallTimer();
                showToast('محیط تماس بارگذاری شد. اتصال جلسه و مجوزهای رسانه در سرویس تماس انجام می‌شود.', 'success');
            };
            iframe.onerror = () => {
                if (settled || attemptId !== callAttemptId) return;
                settled = true;
                clearIframeLoadTimeout();
                void handleCallLoadFailure('بارگذاری صفحه تماس ناموفق بود. اتصال اینترنت یا دسترسی به سرور را بررسی کنید.', loadingOverlay);
            };
            iframeLoadTimeout = window.setTimeout(() => {
                if (settled || attemptId !== callAttemptId) return;
                settled = true;
                clearIframeLoadTimeout();
                void handleCallLoadFailure('بارگذاری صفحه تماس بیش از حد طول کشید. اتصال اینترنت و سرور را بررسی و دوباره تلاش کنید.', loadingOverlay);
            }, 30000);
            iframe.src = callUrl;
        }

        document.addEventListener('DOMContentLoaded', () => {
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

                setPageArtworkActive(true);
                callHeader.style.display = 'flex';
                callInfo.style.display = 'none';
                leaveCallBtn.classList.remove('active');
                copyRoomLinkBtn.style.display = 'none';
                loginScreen.style.display = 'flex';
                callContainer.classList.remove('active');
                actionSelection.style.display = 'block';
                successMessage.style.display = 'none';
                formSections.forEach(section => section.classList.remove('active'));
                populatePreviousRooms();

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

        function buildSavedRoomLinks(roomId, password, miniPreview) {
            const common = [`room=${roomId}`, ...(password ? [`p=${password}`] : []), ...(miniPreview ? ['minipreview'] : [])];
            const roomLink = buildCallUrl(common);
            // Both participants use the same VDO.Ninja room URL; create/join is app-side metadata only.
            return { guestLink: roomLink, hostLink: roomLink };
        }

        function normalizeSavedRoom(room, fallbackRole = 'legacy') {
            if (!room || typeof room !== 'object') return null;
            const roomId = typeof room.roomId === 'string' ? room.roomId.trim() : '';
            const name = typeof room.name === 'string' ? room.name.trim() : '';
            if (!/^[a-zA-Z0-9]{6,49}$/.test(roomId) || !/^[a-zA-Z0-9]+$/.test(name)) return null;
            const password = typeof room.password === 'string' && /^[a-zA-Z0-9]{0,49}$/.test(room.password) ? room.password : '';
            const miniPreview = Boolean(room.miniPreview);
            const role = ['host', 'guest'].includes(room.role) ? room.role : fallbackRole;
            const createdAt = Number(room.createdAt || room.timestamp) || Date.now();
            const lastUsedAt = Number(room.lastUsedAt || room.timestamp) || createdAt;
            // Persisted URLs are untrusted; rebuild both from canonical room fields.
            const { hostLink, guestLink } = buildSavedRoomLinks(roomId, password, miniPreview);
            return { roomId, name, password, miniPreview, role, hostLink, guestLink, createdAt, lastUsedAt };
        }

        function getSavedRooms() {
            const stored = readStoredJson('savedRooms', null);
            if (stored && stored.version === 2 && Array.isArray(stored.rooms)) {
                return stored.rooms.map(room => normalizeSavedRoom(room)).filter(Boolean);
            }
            const legacyRooms = readStoredJson('previousRooms', []);
            const migrated = (Array.isArray(legacyRooms) ? legacyRooms : [])
                .map(room => normalizeSavedRoom(room, 'legacy')).filter(Boolean);
            localStorage.setItem('savedRooms', JSON.stringify({ version: 2, rooms: migrated.slice(0, MAX_ROOMS) }));
            return migrated.slice(0, MAX_ROOMS);
        }

        function loadStoredData() {
            try {
                const storedCallInfo = readStoredJson('callInfo', {});
                const storedUserInfo = readStoredJson('userInfo', {});
                callInfo = {
                    roomId: typeof storedCallInfo.roomId === 'string' ? storedCallInfo.roomId : '',
                    password: typeof storedCallInfo.password === 'string' ? storedCallInfo.password : '',
                    miniPreview: Boolean(storedCallInfo.miniPreview),
                    role: ['host', 'guest'].includes(storedCallInfo.role) ? storedCallInfo.role : 'host',
                    hostLink: typeof storedCallInfo.hostLink === 'string' ? storedCallInfo.hostLink : '',
                    guestLink: typeof storedCallInfo.guestLink === 'string' ? storedCallInfo.guestLink : ''
                };
                userInfo = { name: typeof storedUserInfo.name === 'string' ? storedUserInfo.name : '' };
                getSavedRooms();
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
                const createPassword = document.getElementById('roomPassword');
                const joinPassword = document.getElementById('joinRoomPassword');
                if (createPassword) createPassword.value = callInfo.role === 'host' ? (callInfo.password || '') : '';
                if (joinPassword) joinPassword.value = callInfo.role === 'guest' ? (callInfo.password || '') : '';
            } catch (error) {
                console.error('Error in loadStoredData:', error);
                showToast('خطا در بارگذاری داده‌های ذخیره‌شده', 'error');
            }
        }

        function saveToLocalStorage() {
            try {
                // miniPreview is captured from the active create/join form before saving.
                callInfo.miniPreview = Boolean(callInfo.miniPreview);
                const role = callInfo.role === 'guest' ? 'guest' : 'host';
                const { hostLink, guestLink } = buildSavedRoomLinks(callInfo.roomId, callInfo.password || '', Boolean(callInfo.miniPreview));
                callInfo.guestLink = guestLink;
                callInfo.hostLink = hostLink;
                localStorage.setItem('callInfo', JSON.stringify({
                    roomId: callInfo.roomId || '', password: callInfo.password || '',
                    miniPreview: Boolean(callInfo.miniPreview), role, hostLink, guestLink
                }));
                localStorage.setItem('userInfo', JSON.stringify({ name: userInfo.name || '' }));
                const rooms = getSavedRooms();
                const now = Date.now();
                const existing = rooms.find(room => room.role === role && room.roomId === callInfo.roomId);
                const record = {
                    roomId: callInfo.roomId, name: userInfo.name, password: callInfo.password || '',
                    miniPreview: Boolean(callInfo.miniPreview), role, hostLink, guestLink,
                    createdAt: existing ? existing.createdAt : now, lastUsedAt: now
                };
                const updated = [record, ...rooms.filter(room => !(room.role === role && room.roomId === callInfo.roomId))]
                    .sort((a, b) => b.lastUsedAt - a.lastUsedAt).slice(0, MAX_ROOMS);
                localStorage.setItem('savedRooms', JSON.stringify({ version: 2, rooms: updated }));
                populatePreviousRooms();
            } catch (error) {
                console.error('Error in saveToLocalStorage:', error);
                showToast('خطا در ذخیره‌سازی داده‌ها', 'error');
            }
        }

        function populatePreviousRooms() {
            try {
                const createContainers = [document.getElementById('previousCreateRooms')].filter(Boolean);
                const joinContainers = [document.getElementById('previousJoinRooms')].filter(Boolean);
                if (!createContainers.length && !joinContainers.length) return;
                [...createContainers, ...joinContainers].forEach(container => { container.textContent = ''; });
                const rooms = getSavedRooms();
                const renderRoom = (container, room, action) => {
                    const item = document.createElement('div');
                    item.className = 'previous-room';
                    item.textContent = room.roomId + ' (' + room.name + ')';
                    item.setAttribute('role', 'button');
                    item.tabIndex = 0;
                    const select = () => {
                        const isHost = action === 'host';
                        const nameInput = document.getElementById(isHost ? 'userName' : 'joinUserName');
                        const roomInput = document.getElementById(isHost ? 'roomId' : 'joinRoomId');
                        const passwordInput = document.getElementById(isHost ? 'roomPassword' : 'joinRoomPassword');
                        const previewInput = document.getElementById(isHost ? 'miniPreviewCreate' : 'miniPreviewJoin');
                        if (nameInput) nameInput.value = room.name;
                        if (roomInput) roomInput.value = room.roomId;
                        if (passwordInput) passwordInput.value = room.password || '';
                        if (previewInput) previewInput.checked = Boolean(room.miniPreview);
                        if (isHost) {
                            callInfo = { roomId: room.roomId, password: room.password || '', miniPreview: Boolean(room.miniPreview), role: 'host', hostLink: room.hostLink, guestLink: room.guestLink };
                            userInfo = { name: room.name };
                            const roomIdDisplay = document.getElementById('roomIdDisplay');
                            const roomPassDisplay = document.getElementById('roomPassDisplay');
                            const roomLinkDisplay = document.getElementById('roomLinkDisplay');
                            const passwordDisplaySection = document.getElementById('passwordDisplaySection');
                            const successMessage = document.getElementById('successMessage');
                            if (roomIdDisplay) roomIdDisplay.textContent = room.roomId;
                            if (roomPassDisplay) roomPassDisplay.textContent = room.password || 'بدون رمز';
                            if (roomLinkDisplay) roomLinkDisplay.textContent = room.guestLink;
                            if (passwordDisplaySection) passwordDisplaySection.style.display = room.password ? 'flex' : 'none';
                            if (successMessage) successMessage.style.display = 'block';
                            // Rebuild host readiness after leaving/resetting a previous session.
                            preloadHostCallFrame(room.hostLink);
                        }
                        item.classList.add('selected');
                    };
                    item.onclick = select;
                    item.onkeydown = event => {
                        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(); }
                    };
                    container.appendChild(item);
                };
                rooms.filter(room => room.role === 'host' || room.role === 'legacy')
                    .forEach(room => createContainers.forEach(container => renderRoom(container, room, 'host')));
                rooms.filter(room => room.role === 'guest' || room.role === 'legacy')
                    .forEach(room => joinContainers.forEach(container => renderRoom(container, room, 'guest')));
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
                    toggle.querySelector('use')?.setAttribute('href', '#icon-eye-slash');
                } else {
                    input.type = 'password';
                    toggle.querySelector('use')?.setAttribute('href', '#icon-eye');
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

        function selectAction(action, preserveRoom = false) {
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
                    if (!preserveRoom) generateRoomId();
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

        async function backToActionSelection() {
            try {
                await cancelHostPreload();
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
            const status = document.getElementById('hostPreloadStatus');
            const enterButton = document.getElementById('enterCallBtn');
            if (!iframe || !status || !enterButton) {
                console.error('Host preload elements are missing');
                showToast('امکان آماده‌سازی محیط تماس وجود ندارد. صفحه را رفرش کنید.', 'error');
                return;
            }

            if (hostFramePreloadTimeout !== null) {
                window.clearTimeout(hostFramePreloadTimeout);
                hostFramePreloadTimeout = null;
            }
            clearIframeLoadTimeout();
            const attemptId = ++callAttemptId;
            hostFramePreloadState = 'loading';
            hostFramePreloadUrl = callUrl;
            enterButton.disabled = true;
            enterButton.setAttribute('aria-disabled', 'true');
            status.className = 'host-preload-status is-loading';
            status.setAttribute('aria-live', 'polite');
            status.innerHTML = '<span class="host-preload-spinner" aria-hidden="true"></span><span>در حال اتصال به سرور RemoteVM و بارگذاری محیط تماس…</span>';

            iframe.onload = () => {
                if (attemptId !== callAttemptId || !iframe.isConnected) return;
                if (hostFramePreloadTimeout !== null) {
                    window.clearTimeout(hostFramePreloadTimeout);
                    hostFramePreloadTimeout = null;
                }
                hostFramePreloadState = 'ready';
                enterButton.disabled = false;
                enterButton.setAttribute('aria-disabled', 'false');
                status.className = 'host-preload-status is-ready';
                status.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#icon-check-circle"></use></svg><span>محیط تماس بارگذاری شد؛ اکنون می‌توانید وارد شوید.</span>';
            };

            iframe.onerror = () => {
                if (attemptId !== callAttemptId || !iframe.isConnected) return;
                void failHostFramePreload(attemptId);
            };

            hostFramePreloadTimeout = window.setTimeout(() => {
                if (attemptId !== callAttemptId) return;
                void failHostFramePreload(attemptId);
            }, 30000);

            iframe.src = callUrl;
        }

        async function failHostFramePreload(attemptId) {
            if (attemptId !== callAttemptId) return;
            if (hostFramePreloadTimeout !== null) {
                window.clearTimeout(hostFramePreloadTimeout);
                hostFramePreloadTimeout = null;
            }
            callAttemptId += 1;
            hostFramePreloadState = 'failed';
            await requestEmbeddedCallHangup();
            resetVideoFrame();
            hostFramePreloadState = 'failed';
            const status = document.getElementById('hostPreloadStatus');
            const enterButton = document.getElementById('enterCallBtn');
            if (enterButton) {
                enterButton.disabled = true;
                enterButton.setAttribute('aria-disabled', 'true');
            }
            if (status) {
                status.className = 'host-preload-status is-error';
                status.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#icon-alert-circle"></use></svg><span>بارگذاری محیط تماس ناموفق بود. اتصال اینترنت را بررسی کنید و دوباره «ایجاد و ورود» را بزنید.</span>';
            }
            showToast('بارگذاری محیط تماس از سرور RemoteVM ناموفق بود.', 'error');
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
                if (password && !/^[a-zA-Z0-9]{1,49}$/.test(password)) {
                    roomPasswordInput.classList.add('error');
                    document.getElementById('roomPasswordError').classList.add('active');
                    showToast('رمز عبور باید حداکثر ۴۹ کاراکتر و فقط شامل حروف انگلیسی و اعداد باشد', 'error');
                    return;
                }

                if (!/^[a-zA-Z0-9]{6,49}$/.test(roomId)) {
                    showToast('شناسه اتاق باید بین ۶ تا ۴۹ کاراکتر و فقط شامل حروف انگلیسی و اعداد باشد', 'error');
                    return;
                }

                const roomParams = [`room=${roomId}`];
                if (password) roomParams.push(`p=${password}`);
                if (miniPreview) roomParams.push('minipreview');
                const link = buildCallUrl(roomParams);
                callInfo = { roomId, password, miniPreview, role: 'host', guestLink: link, hostLink: link };
                userInfo = { name: userName };
                saveToLocalStorage();
                
                roomIdDisplay.textContent = roomId;
                roomPassDisplay.textContent = password || 'بدون رمز';
                roomLinkDisplay.textContent = link;
                passwordDisplaySection.style.display = password ? 'flex' : 'none';
                successMessage.style.display = 'block';
                // Bring the newly revealed enter action into view while the call iframe preloads.
                window.requestAnimationFrame(() => {
                    const enterButton = document.getElementById('enterCallBtn');
                    if (!enterButton || !enterButton.isConnected) return;
                    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                    enterButton.scrollIntoView({
                        behavior: prefersReducedMotion ? 'auto' : 'smooth',
                        block: 'center'
                    });
                });
                showToast('اطلاعات دعوت آماده شد؛ در حال بارگذاری محیط تماس...', 'success');

                preloadHostCallFrame(callInfo.guestLink);
            } catch (error) {
                console.error('Error in createCall:', error);
                showToast('خطا در ایجاد تماس. لطفاً دوباره تلاش کنید.', 'error');
            }
        }

        async function enterCall() {
            if (callRequestInProgress || hostFramePreloadState !== 'ready') return;
            callRequestInProgress = true;
            setPageArtworkActive(false);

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

                if (!loginScreen || !callContainer || !callInfoElement || !leaveCallBtn || !copyRoomLinkBtn || !callNameDisplay || !userNameDisplay || !userInfoDisplay || !iframe) {
                    throw new Error('Required call interface elements are missing');
                }

                // Reuse the already loaded iframe. Media permissions remain managed by the call service.
                iframe.onload = null;
                iframe.onerror = null;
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
                updateSideMenu();

                callRequestInProgress = false;
                startCallTimer();
                showToast('محیط تماس بارگذاری شد. اتصال جلسه و مجوزهای رسانه در سرویس تماس انجام می‌شود.', 'success');
            } catch (error) {
                console.error('Error in enterCall:', error);
                callRequestInProgress = false;
                setPageArtworkActive(true);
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
                if (!/^[a-zA-Z0-9]{6,49}$/.test(roomId)) {
                    roomIdInput.classList.add('error');
                    document.getElementById('joinRoomIdError').classList.add('active');
                    loadingOverlay.classList.remove('active');
                    return;
                }
                if (password && !/^[a-zA-Z0-9]{1,49}$/.test(password)) {
                    roomPasswordInput.classList.add('error');
                    document.getElementById('joinRoomPasswordError').classList.add('active');
                    loadingOverlay.classList.remove('active');
                    showToast('رمز عبور باید حداکثر ۴۹ کاراکتر و فقط شامل حروف انگلیسی و اعداد باشد', 'error');
                    return;
                }

                callRequestInProgress = true;
                setPageArtworkActive(false);
                // Do not request camera/microphone access in the parent page.
                // Load the room first so the embedded call service can present its
                // own permission prompt and device-selection experience.
                const roomParams = [`room=${roomId}`];
                if (password) roomParams.push(`p=${password}`);
                if (miniPreview) roomParams.push('minipreview');
                const roomLink = buildCallUrl(roomParams);
                callInfo = { roomId, password, miniPreview, role: 'guest', guestLink: roomLink, hostLink: roomLink };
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
                await restoreLoginAfterCallFailure();
            }
        }

        async function restoreLoginAfterCallFailure() {
            callRequestInProgress = false;
            clearIframeLoadTimeout();
            const loadingOverlay = document.getElementById('loadingOverlay');
            const loginScreen = document.getElementById('loginScreen');
            const callContainer = document.getElementById('callContainer');
            const callInfoElement = document.getElementById('callInfo');
            const leaveCallBtn = document.getElementById('leaveCallBtn');
            const copyRoomLinkBtn = document.getElementById('copyRoomLinkBtn');

            if (loadingOverlay) loadingOverlay.classList.remove('active');
            setPageArtworkActive(true);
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
            await requestEmbeddedCallHangup();
            resetVideoFrame();
        }

        async function handleCallLoadFailure(message, loadingOverlay) {
            console.error('Call iframe failed to load:', message);
            if (loadingOverlay) loadingOverlay.classList.remove('active');
            await restoreLoginAfterCallFailure();
            showToast(message, 'error');
        }

        function resetHostFramePreloadState() {
            if (hostFramePreloadTimeout !== null) {
                window.clearTimeout(hostFramePreloadTimeout);
                hostFramePreloadTimeout = null;
            }
            hostFramePreloadState = 'idle';
            hostFramePreloadUrl = '';
            const enterButton = document.getElementById('enterCallBtn');
            if (enterButton) {
                enterButton.disabled = true;
                enterButton.setAttribute('aria-disabled', 'true');
            }
        }

        async function cancelHostPreload() {
            const active = hostFramePreloadState === 'loading' || hostFramePreloadState === 'ready' || Boolean(hostFramePreloadUrl);
            if (!active) { resetHostFramePreloadState(); return; }
            callAttemptId += 1;
            callRequestInProgress = false;
            if (hostFramePreloadTimeout !== null) { window.clearTimeout(hostFramePreloadTimeout); hostFramePreloadTimeout = null; }
            await requestEmbeddedCallHangup();
            resetVideoFrame();
        }

        function requestEmbeddedCallHangup() {
            const iframe = document.getElementById('mainVideoFrame');
            if (!iframe || !iframe.contentWindow || !iframe.src) return Promise.resolve(false);

            let messageSent = false;
            try {
                // VDO.Ninja IFRAME API: close:true requests a normal hangup.
                // The remote service is cross-origin; never use '*' as targetOrigin.
                iframe.contentWindow.postMessage({ close: true }, new URL(SERVER_URL).origin);
                messageSent = true;
            } catch (error) {
                console.warn('Unable to send embedded call hangup:', error);
            }

            // postMessage has no guaranteed close acknowledgement. Give the embedded
            // page a short task window to process the command, then tear down its context.
            return new Promise(resolve => window.setTimeout(() => resolve(messageSent), 250));
        }

        function resetVideoFrame() {
            try {
                clearIframeLoadTimeout();
                resetHostFramePreloadState();
                callAttemptId += 1;
                const videoContainer = document.getElementById('videoContainer');
                if (!videoContainer) {
                    console.error('Video container not found');
                    return;
                }
                const oldIframe = document.getElementById('mainVideoFrame');
                if (oldIframe) {
                    // Detach pending callbacks before removing the old browsing context.
                    oldIframe.onload = null;
                    oldIframe.onerror = null;
                    oldIframe.remove();
                }
                const newIframe = document.createElement('iframe');
                newIframe.id = 'mainVideoFrame';
                newIframe.className = 'video-iframe';
                newIframe.title = 'محیط تماس تصویری RemoteVM';
                newIframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
                newIframe.setAttribute('allow', 'camera; microphone; display-capture; fullscreen');
                newIframe.setAttribute('allowfullscreen', '');
                videoContainer.appendChild(newIframe);
            } catch (error) {
                console.error('Error in resetVideoFrame:', error);
                showToast('خطا در بازنشانی ویدئو', 'error');
            }
        }

        async function leaveCall() {
            const callContainer = document.getElementById('callContainer');
            if (leaveCallInProgress) return;
            if (!callContainer || !callContainer.classList.contains('active')) {
                resetUI();
                return;
            }

            if (!confirm('آیا از خروج از تماس اطمینان دارید؟')) return;
            leaveCallInProgress = true;
            try {
                callRequestInProgress = false;
                clearIframeLoadTimeout();
                callAttemptId += 1;
                if (timerInterval) {
                    clearInterval(timerInterval);
                    timerInterval = null;
                }
                callStartTime = null;

                // Ask the embedded VDO.Ninja page to hang up before destroying its iframe.
                await requestEmbeddedCallHangup();

                if (localStream) {
                    localStream.getTracks().forEach(track => {
                        track.stop();
                        track.enabled = false;
                    });
                    localStream = null;
                }

                callInfo = {};
                userInfo = {};
                resetUI();
                showToast('از تماس خارج شدید؛ فهرست ورودهای قبلی آماده است.', 'success');
            } catch (error) {
                console.error('Error in leaveCall:', error);
                showToast('خطا در خروج از تماس؛ محیط تماس بازنشانی شد.', 'error');
                resetUI();
            } finally {
                leaveCallInProgress = false;
            }
        }

        function setPageArtworkActive(active) {
            document.body.classList.toggle('call-flow-active', !active);
        }

        function showToast(message, type = 'success') {
            const toast = document.getElementById('toast');
            const toastMessage = document.getElementById('toastMessage');
            if (toast && toastMessage) {
                const normalizedType = ['success', 'error', 'warning'].includes(type) ? type : 'success';
                const iconUse = toast.querySelector('use');
                toastMessage.textContent = message;
                toast.dataset.type = normalizedType;
                toast.classList.remove('toast--success', 'toast--error', 'toast--warning');
                toast.classList.add('toast--' + normalizedType, 'show');
                toast.setAttribute('role', normalizedType === 'success' ? 'status' : 'alert');
                toast.setAttribute('aria-live', normalizedType === 'success' ? 'polite' : 'assertive');
                if (iconUse) iconUse.setAttribute('href', normalizedType === 'success' ? '#icon-check-circle' : '#icon-alert-circle');
                if (toast._dismissTimer) window.clearTimeout(toast._dismissTimer);
                toast._dismissTimer = window.setTimeout(() => {
                    toast.classList.remove('show');
                    toast._dismissTimer = null;
                }, 3600);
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
                const roomLink = buildSavedRoomLinks(callInfo.roomId, callInfo.password || '', Boolean(callInfo.miniPreview)).guestLink;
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
