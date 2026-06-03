/**
 * App — Main controller.
 *
 * Responsibilities:
 *   - Initialize all modules on DOMContentLoaded
 *   - Handle sidebar navigation with lifecycle (destroy old → render new)
 *   - Coordinate GSAP page transitions
 *
 * Architecture (Matt Pocock style):
 *   Each module exposes { init, render, destroy }.
 *   App treats them as interchangeable units behind that interface.
 */

const App = (() => {
  /* ---- Module registry ---- */
  const MODULES = {
    learning: LearningModule,
    review: ReviewModule,
    ddl: DdlModule,
    pomodoro: PomodoroModule,
    api: ApiModule,
    profile: ProfileModule,
    mistakes: MistakesModule,
  };

  let _currentModule = 'learning';
  let _navItems = null;
  let _modules = null;

  /* ====== Navigation ====== */
  function navigateTo(moduleName) {
    if (moduleName === _currentModule) return;

    const module = MODULES[moduleName];
    if (!module) return;

    /* Destroy current */
    const current = MODULES[_currentModule];
    if (current && typeof current.destroy === 'function') {
      current.destroy();
    }

    /* Update DOM */
    _navItems.forEach((item) => {
      item.classList.toggle('active', item.dataset.module === moduleName);
    });

    _modules.forEach((el) => {
      el.classList.remove('active');
    });

    const targetEl = document.getElementById(`module-${moduleName}`);
    if (targetEl) {
      targetEl.classList.add('active');
      _currentModule = moduleName;

      /* Animate entrance */
      GsapAnim.pageEnter(targetEl);

      /* Render module */
      if (typeof module.render === 'function') {
        module.render();
      }

      /* Refresh dashboard */
      if (typeof VolumeTracker !== 'undefined') {
        VolumeTracker.renderDashboard('dashboardMini');
      }
    }
  }

  /* ====== Init ====== */
  function init() {
    _navItems = document.querySelectorAll('.nav-item');
    _modules = document.querySelectorAll('.module');

    /* Init all modules */
    Object.values(MODULES).forEach((mod) => {
      if (typeof mod.init === 'function') mod.init();
    });

    /* Init global overlay modules */
    if (typeof HistoryModule !== 'undefined' && typeof HistoryModule.init === 'function') {
      HistoryModule.init();
    }

    /* Init volume tracker dashboard */
    if (typeof VolumeTracker !== 'undefined' && typeof VolumeTracker.renderDashboard === 'function') {
      VolumeTracker.renderDashboard('dashboardMini');
    }

    /* Nav click events */
    _navItems.forEach((item) => {
      item.addEventListener('click', () => {
        navigateTo(item.dataset.module);
      });
    });

    /* Render initial module */
    const initialModule = document.querySelector('.module.active');
    if (initialModule) {
      const id = initialModule.id.replace('module-', '');
      _currentModule = id;
      if (typeof MODULES[id].render === 'function') {
        MODULES[id].render();
      }
      /* Animate initial view */
      GsapAnim.pageEnter(initialModule);
    }
  }

  /* ====== Public API ====== */
  return { init, navigateTo };
})();

/* ---- Boot ---- */
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
