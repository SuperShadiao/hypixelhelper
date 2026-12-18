// 主题切换：跟随系统 / 浅色 / 深色
// 存储优先级：主站共享 cookie（登录后由 passport 写入） > 本机 localStorage > 跟随系统
(function () {
    var KEY = 'xsd_theme';
    var MODES = ['auto', 'light', 'dark'];
    var root = document.documentElement;
    var media = window.matchMedia('(prefers-color-scheme: dark)');

    function readCookie() {
        var match = document.cookie.match(/(?:^|;\s*)xsd_theme=(auto|light|dark)(?:;|$)/);
        return match ? match[1] : '';
    }

    function savedMode() {
        var value = readCookie();
        if (MODES.indexOf(value) >= 0) return value;
        try {
            value = localStorage.getItem(KEY) || '';
        } catch (err) {
            value = '';
        }
        return MODES.indexOf(value) >= 0 ? value : 'auto';
    }

    function resolve(mode) {
        if (mode !== 'auto') return mode;
        return media.matches ? 'dark' : 'light';
    }

    var lastTheme = null;

    function apply() {
        var mode = savedMode();
        var theme = resolve(mode);
        root.setAttribute('data-theme', theme);
        root.setAttribute('data-theme-mode', mode);
        root.style.colorScheme = theme;
        var buttons = document.querySelectorAll('[data-theme-value]');
        for (var i = 0; i < buttons.length; i += 1) {
            var active = buttons[i].getAttribute('data-theme-value') === mode;
            buttons[i].classList.toggle('active', active);
            buttons[i].setAttribute('aria-pressed', active ? 'true' : 'false');
        }
        if (theme !== lastTheme) {
            lastTheme = theme;
            syncCodeTheme(theme);
            document.dispatchEvent(new CustomEvent('xsd-theme-change', {
                detail: { theme: theme, mode: mode },
            }));
        }
    }

    // 代码高亮主题：成对引入 light/dark 两套 hljs 样式，按当前主题启用其中一套
    function syncCodeTheme(theme) {
        var links = document.querySelectorAll('link[data-hljs-theme]');
        for (var i = 0; i < links.length; i += 1) {
            links[i].media = links[i].getAttribute('data-hljs-theme') === theme ? 'all' : 'not all';
        }
    }

    function writeSharedCookie(mode) {
        if (!/(^|\.)xiaoshadiao\.club$/.test(location.hostname)) return;
        var secure = location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = KEY + '=' + mode + '; Domain=xiaoshadiao.club; Path=/; Max-Age=31536000; SameSite=Lax' + secure;
    }

    function passportBase() {
        if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
            return 'http://localhost:3000';
        }
        return 'https://passport.xiaoshadiao.club';
    }

    function save(mode) {
        try {
            localStorage.setItem(KEY, mode);
        } catch (err) {
            // 隐私模式等场景下忽略
        }
        writeSharedCookie(mode);
        apply();
        // 登录状态下同步到 passport 账号，未登录返回 401 可忽略
        fetch(passportBase() + '/api/settings/theme', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ theme: mode }),
        }).catch(function () {});
    }

    document.addEventListener('click', function (event) {
        var target = event.target;
        var button = target && target.closest ? target.closest('[data-theme-value]') : null;
        if (!button) return;
        event.preventDefault();
        save(button.getAttribute('data-theme-value'));
    });

    // 顶栏导航溢出时，滚轮在导航区域改为横向滚动导航，而不是滚动页面
    document.addEventListener('wheel', function (event) {
        var target = event.target;
        var nav = target && target.closest ? target.closest('.nav-container') : null;
        if (!nav) return;
        var maxScroll = nav.scrollWidth - nav.clientWidth;
        if (maxScroll <= 0) return;
        var delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
        // Firefox 的行滚动模式单位更小，放大到接近像素
        if (event.deltaMode === 1) delta *= 16;
        if (!delta) return;
        // 已经到两端时交还页面滚动
        if ((delta < 0 && nav.scrollLeft <= 0) || (delta > 0 && nav.scrollLeft >= maxScroll - 1)) return;
        event.preventDefault();
        nav.scrollLeft = Math.max(0, Math.min(maxScroll, nav.scrollLeft + delta));
    }, { passive: false });

    function onSystemChange() {
        if (savedMode() === 'auto') apply();
    }

    if (media.addEventListener) {
        media.addEventListener('change', onSystemChange);
    } else if (media.addListener) {
        media.addListener(onSystemChange);
    }

    // 顶栏是异步注入的，出现切换按钮后同步选中态
    function watchHeader() {
        if (!document.body) return;
        apply();
        var observer = new MutationObserver(function () {
            if (document.querySelector('[data-theme-value]')) apply();
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    apply();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', watchHeader);
    } else {
        watchHeader();
    }
})();
