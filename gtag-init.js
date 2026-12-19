(function () {
    var hostname = location.hostname;
    var isLocal = hostname === '127.0.0.1' || hostname === 'localhost';

    window.dataLayer = window.dataLayer || [];

    if (isLocal) {
        window.gtag = function () {};
        return;
    }

    window.gtag = function () {
        window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', 'G-45SJ0Q6NY7');

    var tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=G-45SJ0Q6NY7';
    document.head.appendChild(tag);
})();
