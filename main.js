/* RideReady Website: Interactions
   Campaign hrefs already include pt=619956, so they work with JavaScript
   off. This constant is the single provider token; on load it is written
   into every campaign link. */

const APP_STORE_PROVIDER_TOKEN = "619956";

(function () {
    'use strict';

    function applyAppStoreProviderToken() {
        const token = APP_STORE_PROVIDER_TOKEN;
        if (!token) return;

        const encoded = encodeURIComponent(token);
        const stamp = (value) => value.replace(/([?&])pt=[^&#]*/g, '$1pt=' + encoded);

        document.querySelectorAll('a[href*="apps.apple.com/app/apple-store/"]').forEach((anchor) => {
            const href = anchor.getAttribute('href');
            if (!href) return;
            const next = stamp(href);
            if (next !== href) anchor.setAttribute('href', next);
        });
        document.querySelectorAll('script[type="application/ld+json"]').forEach((node) => {
            if (!node.textContent || node.textContent.indexOf('apps.apple.com/app/apple-store/') === -1) return;
            const next = stamp(node.textContent);
            if (next !== node.textContent) node.textContent = next;
        });
    }

    function sanitizeCampaignToken(value) {
        return String(value || '')
            .toLowerCase()
            .replace(/[^a-z0-9_-]+/g, '_')
            .replace(/^[_-]+|[_-]+$/g, '')
            .slice(0, 30)
            .replace(/[_-]+$/g, '');
    }

    function readUtmBag() {
        const params = new URLSearchParams(window.location.search);
        const fromUrl = {
            source: params.get('utm_source') || '',
            medium: params.get('utm_medium') || '',
            campaign: params.get('utm_campaign') || ''
        };
        if (fromUrl.source || fromUrl.medium || fromUrl.campaign) {
            try {
                sessionStorage.setItem('rr_utm', JSON.stringify(fromUrl));
            } catch (err) {}
            return fromUrl;
        }
        try {
            const stored = sessionStorage.getItem('rr_utm');
            if (!stored) return fromUrl;
            const parsed = JSON.parse(stored);
            if (!parsed || typeof parsed !== 'object') return fromUrl;
            return {
                source: typeof parsed.source === 'string' ? parsed.source : '',
                medium: typeof parsed.medium === 'string' ? parsed.medium : '',
                campaign: typeof parsed.campaign === 'string' ? parsed.campaign : ''
            };
        } catch (err) {
            return fromUrl;
        }
    }

    function deriveCampaignToken(utm) {
        const source = sanitizeCampaignToken(utm.source);
        const medium = sanitizeCampaignToken(utm.medium);
        const campaign = sanitizeCampaignToken(utm.campaign);
        let raw = '';
        if (source && campaign) {
            raw = (campaign.indexOf(source) === 0 || campaign.indexOf('_') !== -1)
                ? campaign
                : source + '_' + campaign;
        } else if (campaign) {
            raw = campaign;
        } else if (source && medium) {
            raw = source + '_' + medium;
        } else if (source) {
            raw = source;
        }
        return sanitizeCampaignToken(raw);
    }

    function stampCampaignToken(href, token) {
        if (!href || !token) return href;
        if (/[?&]ct=/.test(href)) {
            return href.replace(/([?&])ct=[^&#]*/g, '$1ct=' + token);
        }
        return href + (href.indexOf('?') === -1 ? '?' : '&') + 'ct=' + token;
    }

    function applyAppStoreCampaignToken() {
        const token = deriveCampaignToken(readUtmBag());
        if (!token) return;
        document.querySelectorAll('a[href*="apps.apple.com"]').forEach((anchor) => {
            const href = anchor.getAttribute('href');
            if (!href) return;
            const next = stampCampaignToken(href, token);
            if (next !== href) anchor.setAttribute('href', next);
        });
    }

    applyAppStoreProviderToken();
    applyAppStoreCampaignToken();

    function readAppStorePlacement(anchor, href, fallbackLocation) {
        let placement = '';
        try {
            placement = new URL(href, window.location.href).searchParams.get('ct') || '';
        } catch (err) {
            placement = '';
        }
        if (!placement && href) {
            const match = String(href).match(/[?&](?:amp;)?ct=([^&#]+)/);
            if (match && match[1]) {
                try {
                    placement = decodeURIComponent(match[1]);
                } catch (err) {
                    placement = match[1];
                }
            }
        }
        if (!placement && anchor) {
            placement = anchor.getAttribute('data-cta-location') || '';
        }
        if (!placement) {
            placement = fallbackLocation || '';
        }
        return placement;
    }

    // Nav scroll state
    const nav = document.getElementById('nav');
    let lastScroll = 0;

    function onScroll() {
        const y = window.scrollY;
        if (y > 20) {
            nav.classList.add('scrolled');
        } else {
            nav.classList.remove('scrolled');
        }
        lastScroll = y;
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Reveal on scroll
    const reveals = document.querySelectorAll('.reveal');

    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry, i) => {
                    if (entry.isIntersecting) {
                        // Stagger siblings
                        const parent = entry.target.parentElement;
                        const siblings = Array.from(parent.querySelectorAll('.reveal'));
                        const idx = siblings.indexOf(entry.target);
                        const delay = idx >= 0 ? idx * 80 : 0;

                        setTimeout(() => {
                            entry.target.classList.add('visible');
                        }, delay);

                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
        );

        reveals.forEach((el) => observer.observe(el));
    } else {
        // Fallback: show everything
        reveals.forEach((el) => el.classList.add('visible'));
    }

    // Mobile nav: link clicks close it; the button toggles it.
    const navLinks = document.querySelector('.nav-links');
    if (navLinks) {
        navLinks.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('open');
            });
        });
    }

    const navToggle = document.querySelector('.nav-toggle');
    if (navToggle) {
        navToggle.addEventListener('click', () => {
            document.querySelector('.nav-links').classList.toggle('open');
        });
    }

    // Smooth scroll for anchor links (fallback for older browsers)
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
        a.addEventListener('click', function (e) {
            const id = this.getAttribute('href');
            if (id === '#') return;
            const target = document.querySelector(id);
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });

    // CTA analytics tracking
    document.querySelectorAll('[data-cta-type][data-cta-location]').forEach((link) => {
        link.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            const ctaType = this.getAttribute('data-cta-type');
            const location = this.getAttribute('data-cta-location');
            const isAppStore = href && href.indexOf('https://apps.apple.com/') === 0;
            const placement = isAppStore
                ? readAppStorePlacement(this, href, location)
                : (this.getAttribute('data-cta-location') || '');

            if (!href || !ctaType || !location) return;

            // Hash jumps are smooth-scrolled first, which sets defaultPrevented.
            // Record the hero Android waitlist jump here so cta_click still fires.
            if (href.charAt(0) === '#' && ctaType === 'android_waitlist_anchor') {
                if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                if (typeof window.gtag === 'function') {
                    window.gtag('event', 'cta_click', {
                        cta_type: ctaType,
                        location,
                        placement,
                        transport_type: 'beacon'
                    });
                }
                const target = document.querySelector(href);
                if (target) {
                    if (!target.hasAttribute('tabindex')) {
                        target.setAttribute('tabindex', '-1');
                    }
                    try {
                        target.focus({ preventScroll: true });
                    } catch (err) {}
                }
                return;
            }

            if (e.defaultPrevented) return;
            if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

            if (this.target === '_blank') {
                if (typeof window.gtag !== 'function') return;

                window.gtag('event', 'cta_click', {
                    cta_type: ctaType,
                    location,
                    placement,
                    transport_type: 'beacon'
                });

                if (ctaType === 'android_waitlist') {
                    window.gtag('event', 'android_waitlist_click', {
                        location,
                        placement,
                        method: 'google_form',
                        transport_type: 'beacon'
                    });
                }
                return;
            }

            if (this.target && this.target !== '_self') return;

            e.preventDefault();

            const navigate = () => {
                window.location.href = href;
            };

            if (typeof window.gtag !== 'function') {
                navigate();
                return;
            }

            let navigated = false;
            const safeNavigate = () => {
                if (navigated) return;
                navigated = true;
                navigate();
            };

            const isAndroidWaitlist = ctaType === 'android_waitlist';
            let remaining = 1;
            if (isAppStore) remaining += 1;
            if (isAndroidWaitlist) remaining += 1;
            const onSent = () => {
                remaining -= 1;
                if (remaining <= 0) safeNavigate();
            };

            window.gtag('event', 'cta_click', {
                cta_type: ctaType,
                location,
                placement,
                event_callback: onSent
            });

            if (isAppStore) {
                window.gtag('event', 'app_store_click', {
                    placement: readAppStorePlacement(this, href, location),
                    link_url: href,
                    transport_type: 'beacon',
                    event_callback: onSent
                });
            }

            if (isAndroidWaitlist) {
                window.gtag('event', 'android_waitlist_click', {
                    location,
                    placement,
                    method: 'google_form',
                    transport_type: 'beacon',
                    event_callback: onSent
                });
            }

            window.setTimeout(safeNavigate, 150);
        });
    });
})();
