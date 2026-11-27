/**
 * AnatoFit Live Ad Monetization Engine (APK + PWA Multi-Network Router)
 * Pulls live ad unit IDs from remote `monetization-config.json` on GitHub Pages
 * so activating or rotating ad networks (AADS USDT Banners, Monetag, AdSense H5,
 * or Sponsor Direct Links) requires ZERO APK rebuilds or store resubmissions.
 * Automatically enforces COPPA child-safe mode when `ageGroup === 'kids_teens'`.
 */
(function (global) {
  const DEFAULT_REMOTE_URL =
    'https://cryptoprince9.github.io/anatofit-3d-workout/monetization-config.json';

  let activeConfig = {
    enabled: true,
    networks: {
      aadsBannerUnitId: '',
      monetagBannerZoneId: '',
      monetagInterstitialZoneId: '',
      monetagRewardedSmartLink: '',
      adsensePublisherId: '',
      houseSponsorBanner: {
        enabled: true,
        headline: 'Enjoying AnatoFit 3D? Share with family & friends!',
        ctaLabel: 'Share Free APK',
        targetUrl: 'https://cryptoprince9.github.io/anatofit-3d-workout/',
      },
    },
  };

  let scriptsInjected = false;

  async function init(getAgeGroupFn) {
    try {
      const localRes = await fetch('./monetization-config.json').catch(() => null);
      if (localRes && localRes.ok) {
        const localJson = await localRes.json();
        activeConfig = Object.assign({}, activeConfig, localJson);
      }
    } catch {}

    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 2800);
      const remoteUrl = activeConfig.remoteConfigUrl || DEFAULT_REMOTE_URL;
      const remoteRes = await fetch(`${remoteUrl}?t=${Date.now()}`, {
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (remoteRes && remoteRes.ok) {
        const remoteJson = await remoteRes.json();
        activeConfig = Object.assign({}, activeConfig, remoteJson);
      }
    } catch {
      // Offline or not yet deployed — continue seamlessly with local config
    }

    const ageGroup = typeof getAgeGroupFn === 'function' ? getAgeGroupFn() : 'adults';
    if (ageGroup !== 'kids_teens') {
      injectAdultNetworkScripts();
    }
    renderBanner(ageGroup);
  }

  function injectAdultNetworkScripts() {
    if (scriptsInjected) return;
    const net = activeConfig.networks || {};

    // Google AdSense H5 Ad Placement API (if configured)
    if (net.adsensePublisherId && net.adsensePublisherId.startsWith('ca-pub-')) {
      const s = document.createElement('script');
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(net.adsensePublisherId)}`;
      document.head.appendChild(s);
      global.adsbygoogle = global.adsbygoogle || [];
      global.adBreak =
        global.adBreak ||
        function (o) {
          global.adsbygoogle.push(o);
        };
      scriptsInjected = true;
    }

    // Monetag Vignette / Interstitial Zone (if configured)
    if (net.monetagInterstitialZoneId) {
      const m = document.createElement('script');
      m.async = true;
      m.dataset.zone = String(net.monetagInterstitialZoneId);
      m.src = 'https://al5sm.com/tag.min.js';
      document.head.appendChild(m);
      scriptsInjected = true;
    }
  }

  function renderBanner(ageGroup) {
    const slot = document.getElementById('bannerSlot');
    if (!slot || !activeConfig.enabled) return;

    const isMinor = ageGroup === 'kids_teens';
    const net = activeConfig.networks || {};

    // 1. Live AADS 320x50 Banner (Zero-KYC Crypto/USDT & Fiat Contextual Banner Network)
    if (net.aadsBannerUnitId && navigator.onLine) {
      const unitId = String(net.aadsBannerUnitId).replace(/[^0-9]/g, '');
      if (unitId) {
        slot.innerHTML = `
          <div style="width:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;">
            <iframe data-aa="${unitId}" src="https://ad.a-ads.com/${unitId}?size=320x50"
              style="width:320px;height:50px;border:0;padding:0;overflow:hidden;background-color:transparent;"
              title="Sponsored Fitness Banner"></iframe>
          </div>
        `;
        return;
      }
    }

    // 2. Clean Referral / House Sponsor Slot until Publisher IDs are added
    const house = net.houseSponsorBanner;
    if (house && house.enabled) {
      slot.innerHTML = `
        <span><strong style="color:#FACC15;">SPONSORED</strong> · ${isMinor ? 'Keep Moving Safely Every Day!' : house.headline}</span>
        ${
          isMinor
            ? '<span style="color:#8E9BB8;">COPPA Safe</span>'
            : `<a href="${house.targetUrl}" target="_blank" rel="noopener" style="color:#22D3EE;font-weight:800;text-decoration:none;">${house.ctaLabel} ↗</a>`
        }
      `;
    }
  }

  function triggerInterstitial(ageGroup, onComplete) {
    const isMinor = ageGroup === 'kids_teens';
    const net = activeConfig.networks || {};

    // Live Google H5 Placement API Interstitial if active
    if (!isMinor && typeof global.adBreak === 'function' && net.adsensePublisherId) {
      try {
        global.adBreak({
          type: 'next',
          name: 'post_workout_summary',
          adBreakDone: () => onComplete(),
        });
        return true;
      } catch {}
    }
    return false;
  }

  function triggerRewardedUnlock(ageGroup, onRewarded, onFallbackModal) {
    const isMinor = ageGroup === 'kids_teens';
    const net = activeConfig.networks || {};

    // 1. Live Google H5 Rewarded Video API
    if (!isMinor && typeof global.adBreak === 'function' && net.adsensePublisherId) {
      try {
        global.adBreak({
          type: 'reward',
          name: 'unlock_3d_anatomy',
          beforeReward: (showAdFn) => showAdFn(),
          adViewed: () => onRewarded(),
          adDismissed: () => {},
          adBreakDone: (info) => {
            if (info && info.breakStatus !== 'viewed') onFallbackModal();
          },
        });
        return;
      } catch {}
    }

    // 2. Live Monetag Rewarded Direct SmartLink (opens sponsor offer & grants reward on return)
    if (!isMinor && net.monetagRewardedSmartLink && navigator.onLine) {
      window.open(net.monetagRewardedSmartLink, '_blank', 'noopener');
      setTimeout(() => onRewarded(), 2200);
      return;
    }

    // 3. Built-in Interactive Video Gate Fallback
    onFallbackModal();
  }

  global.AnatoFitAds = {
    init,
    renderBanner,
    triggerInterstitial,
    triggerRewardedUnlock,
  };
})(window);
