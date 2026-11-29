import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// execute immediately, module scripts are deferred
{
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      // Se for item do menu mobile, o fluxo coordenado do closeMenu cuida do scroll
      if (anchor.classList.contains('menu-item')) {
        return;
      }
      e.preventDefault();
      const targetId = anchor.getAttribute('href');
      if (targetId && targetId !== '#') {
        const targetElement = document.querySelector(targetId);
        if (targetElement) {
          targetElement.scrollIntoView({
            behavior: 'smooth'
          });
        }
      }
    });
  });

  // --- Funcionalidade de Edição Visual de Imagens ---
  
  // Variáveis de edição
  let fileInput: HTMLInputElement | null = null;
  let currentEditingElement: HTMLElement | null = null;
  const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.hostname.startsWith('192.168.');

  if (isLocalhost) {
    fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.style.display = 'none';
    document.body.appendChild(fileInput);
  }

  // Seletores para todos os elementos que têm imagens/mockups
  const imageElements = document.querySelectorAll('.avatar, .phone-mockup, .phone-mockup-small, .laptop-mockup, .footer-photo, .floating-graphic, .phone-mockup-large, .phone-mockup-comp, .editable-image');

  // Adicionar cursor pointer a todos eles
  imageElements.forEach(el => {
    if (isLocalhost) {
      (el as HTMLElement).style.cursor = 'pointer';
      (el as HTMLElement).title = 'Clique para alterar a imagem';
    }
    
    // Tentar carregar imagem do localStorage caso exista
    const elId = el.getAttribute('id');
    if (elId) {
      el.setAttribute('data-img-id', elId);
      const savedImg = localStorage.getItem(`img_${elId}`);
      if (savedImg) {
        applyImage(el as HTMLElement, savedImg);
      }
    }

    el.addEventListener('click', (e) => {
      e.preventDefault();
      if (!isLocalhost || !fileInput) return;
      currentEditingElement = el as HTMLElement;
      fileInput.click();
    });
  });

  if (fileInput) {
    fileInput.addEventListener('change', (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file && currentEditingElement) {
      const reader = new FileReader();
      
      reader.onload = (event) => {
        const base64Img = event.target?.result as string;
        
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;
            const MAX_WIDTH = 1200; // Reduzido para poupar ainda mais espaço
            const MAX_HEIGHT = 1200;
            
            if (width > height) {
              if (width > MAX_WIDTH) {
                height *= MAX_WIDTH / width;
                width = MAX_WIDTH;
              }
            } else {
              if (height > MAX_HEIGHT) {
                width *= MAX_HEIGHT / height;
                height = MAX_HEIGHT;
              }
            }
            
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.drawImage(img, 0, 0, width, height);
                // Comprimir para JPEG com 60% de qualidade
                const compressedBase64 = canvas.toDataURL('image/jpeg', 0.6);
                
                // Aplicar visualmente
                applyImage(currentEditingElement!, compressedBase64);
                
                // Guardar no localStorage
                const elId = currentEditingElement!.getAttribute('data-img-id');
                if (elId) {
                  try {
                    localStorage.setItem(`img_${elId}`, compressedBase64);
                  } catch (e) {
                    console.warn('LocalStorage cheio!', e);
                    alert('Aviso: Mesmo com compressão, a memória local está cheia. Limpe a cache do navegador.');
                  }
                }
            }
        };
        img.src = base64Img;
      };
      
      reader.readAsDataURL(file);
    }
    // Limpar o input para permitir selecionar o mesmo ficheiro novamente se necessário
    fileInput!.value = '';
  });
  }

  function applyImage(el: HTMLElement, imgData: string) {
    if (el.tagName.toLowerCase() === 'img') {
      (el as HTMLImageElement).src = imgData;
    } else {
      el.style.backgroundImage = `url('${imgData}')`;
    }
  }



  // --- Funcionalidade de Edição de Links ---
  const savedLinks = JSON.parse(localStorage.getItem('savedLinks') || '{}');
  const linkElements = document.querySelectorAll('.editable-link');
  
  linkElements.forEach(el => {
    const id = el.id;
    const anchor = el as HTMLAnchorElement;
    
    // Carregar dados salvos
    if (id && savedLinks[id]) {
      if (savedLinks[id].text) anchor.innerText = savedLinks[id].text;
      if (savedLinks[id].href) anchor.setAttribute('href', savedLinks[id].href);
    }
    
    anchor.style.cursor = 'pointer';
    anchor.title = 'Clique para editar o link';
    
    anchor.addEventListener('click', (e) => {
      e.preventDefault();
      
      const currentText = anchor.innerText;
      const currentHref = anchor.getAttribute('href') || '';
      
      const newText = prompt("Editar texto do link:", currentText);
      if (newText === null) return;
      
      const newHref = prompt("Editar URL (Ex: https://... ou mailto:...):", currentHref);
      if (newHref === null) return;
      
      anchor.innerText = newText;
      anchor.setAttribute('href', newHref);
      
      if (id) {
        const links = JSON.parse(localStorage.getItem('savedLinks') || '{}');
        links[id] = { text: newText, href: newHref };
        localStorage.setItem('savedLinks', JSON.stringify(links));
      }
    });
  });

  // --- Funcionalidade do Menu de Navegação & Acessibilidade Mobile ---
  const menuToggle = document.getElementById('menuToggle');
  const fullscreenMenu = document.getElementById('fullscreenMenu');
  const menuOverlay = document.getElementById('menuOverlay');
  const menuItems = document.querySelectorAll('.menu-item');

  let scrollPosition = 0;

  function openMenu() {
    if (!fullscreenMenu || !menuToggle) return;
    scrollPosition = window.pageYOffset || document.documentElement.scrollTop;
    
    fullscreenMenu.classList.add('active');
    fullscreenMenu.setAttribute('aria-hidden', 'false');
    menuToggle.classList.add('menu-open');
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', 'Fechar menu de navegação');
    
    if (menuOverlay) {
      menuOverlay.classList.add('active');
      menuOverlay.setAttribute('aria-hidden', 'false');
    }

    // Bloqueio de scroll robusto (incluindo iOS Safari)
    document.body.classList.add('menu-open-lock');
    document.body.style.top = `-${scrollPosition}px`;
    document.body.style.position = 'fixed';
    document.body.style.width = '100%';

    // Gestão de foco: focar no primeiro item do menu para acessibilidade
    const firstFocusable = fullscreenMenu.querySelector('a, button') as HTMLElement | null;
    if (firstFocusable) {
      setTimeout(() => firstFocusable.focus(), 50);
    }
  }

  function closeMenu(targetElement?: HTMLElement | null) {
    if (!fullscreenMenu || !menuToggle) return;
    
    const wasOpen = fullscreenMenu.classList.contains('active');
    if (!wasOpen) return;

    fullscreenMenu.classList.remove('active');
    fullscreenMenu.setAttribute('aria-hidden', 'true');
    menuToggle.classList.remove('menu-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Abrir menu de navegação');

    if (menuOverlay) {
      menuOverlay.classList.remove('active');
      menuOverlay.setAttribute('aria-hidden', 'true');
    }

    // Restaurar estilos e posição do body
    document.body.classList.remove('menu-open-lock');
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.width = '';

    if (targetElement) {
      setTimeout(() => {
        targetElement.scrollIntoView({ behavior: 'smooth' });
      }, 30);
    } else {
      window.scrollTo(0, scrollPosition);
      menuToggle.focus();
    }
  }

  if (menuToggle && fullscreenMenu) {
    menuToggle.addEventListener('click', () => {
      const isOpen = fullscreenMenu.classList.contains('active');
      if (isOpen) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    if (menuOverlay) {
      menuOverlay.addEventListener('click', () => closeMenu());
    }

    menuItems.forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const href = item.getAttribute('href');
        let targetEl: HTMLElement | null = null;
        if (href && href.startsWith('#') && href !== '#') {
          targetEl = document.querySelector(href);
        }
        closeMenu(targetEl);
      });
    });

    // Fechar ao pressionar tecla Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && fullscreenMenu.classList.contains('active')) {
        closeMenu();
      }
    });
  }

  // --- Infraestrutura de Internacionalização (i18n) ---
  // Suporte a português europeu (pt-PT) e inglês americano (en-US).
  type SupportedLang = 'pt-PT' | 'en-US';

  let currentLang: SupportedLang = 'pt-PT';

  function getCurrentLang(): SupportedLang {
    return currentLang;
  }

  function applyLanguage(lang: SupportedLang) {
    currentLang = lang;
    document.documentElement.lang = lang;
    
    // Atualiza metadados SEO
    const metaDesc = document.querySelector('meta[name="description"]');
    const ogDesc = document.querySelector('meta[property="og:description"]');
    const twitterDesc = document.querySelector('meta[name="twitter:description"]');
    const ogLocale = document.querySelector('meta[property="og:locale"]');
    
    const descText = lang === 'en-US' 
      ? 'Guilherme Santos, Full-Stack Developer, founder of Saga Future, and creator of Saga Connect. Software development, NFC, 3D printing, and prototyping.'
      : 'Guilherme Santos, Full-Stack Developer, fundador da Saga Future e criador do Saga Connect. Desenvolvimento de software, NFC, impressão 3D e prototipagem.';
    
    if (metaDesc) metaDesc.setAttribute('content', descText);
    if (ogDesc) ogDesc.setAttribute('content', descText);
    if (twitterDesc) twitterDesc.setAttribute('content', descText);
    if (ogLocale) ogLocale.setAttribute('content', lang === 'en-US' ? 'en_US' : 'pt_PT');

    // Atualiza todos os elementos que possuem atributos de i18n
    const translatableElements = document.querySelectorAll<HTMLElement>('[data-i18n-pt]');
    translatableElements.forEach(el => {
      const val = lang === 'en-US' ? el.getAttribute('data-i18n-en') : el.getAttribute('data-i18n-pt');
      if (val) {
        if (val.includes('<') || val.includes('&')) {
          el.innerHTML = val;
        } else {
          el.textContent = val;
        }
      }
    });

    // Atualiza links de descarregamento de CV conforme o idioma
    const heroCvBtn = document.getElementById('heroCvBtn') as HTMLAnchorElement | null;
    const contactoCvBtn = document.getElementById('contactoCvBtn') as HTMLAnchorElement | null;
    const cvHref = lang === 'en-US' ? '/curriculo-guilherme-santos-en.pdf' : '/curriculo-guilherme-santos-pt.pdf';
    const cvDownload = lang === 'en-US' ? 'Resume-Guilherme-Santos-EN.pdf' : 'Curriculo-Guilherme-Santos-PT.pdf';
    if (heroCvBtn) {
      heroCvBtn.href = cvHref;
      heroCvBtn.setAttribute('download', cvDownload);
    }
    if (contactoCvBtn) {
      contactoCvBtn.href = cvHref;
      contactoCvBtn.setAttribute('download', cvDownload);
    }

    // Atualiza estado visual dos seletores
    document.querySelectorAll('.lang-btn').forEach(btn => {
      const btnLang = btn.getAttribute('data-lang');
      if (btnLang === lang) {
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
      } else {
        btn.classList.remove('active');
        btn.setAttribute('aria-pressed', 'false');
      }
    });
  }

  // Event Listeners dos botões de idioma
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const targetLang = btn.getAttribute('data-lang') as SupportedLang;
      if (targetLang && targetLang !== currentLang) {
        applyLanguage(targetLang);
        try {
          localStorage.setItem('preferred_lang', targetLang);
        } catch (err) {}
      }
    });
  });

  // Deteção inicial: Query Param -> localStorage -> Default pt-PT
  const urlParams = new URLSearchParams(window.location.search);
  const langParam = urlParams.get('lang');
  let initialLang: SupportedLang = 'pt-PT';
  if (langParam === 'en' || langParam === 'en-US') {
    initialLang = 'en-US';
  } else if (langParam === 'pt' || langParam === 'pt-PT') {
    initialLang = 'pt-PT';
  } else {
    try {
      const savedLang = localStorage.getItem('preferred_lang') as SupportedLang;
      if (savedLang === 'en-US' || savedLang === 'pt-PT') {
        initialLang = savedLang;
      }
    } catch (err) {}
  }
  applyLanguage(initialLang);

  // Expor para integração global
  (window as any).__i18n = { applyLanguage, getCurrentLang };

  // --- Initialize GSAP Animations ---
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Hero Section (On Load Sequence com clearProps para garantir estado final 100% limpo e visível)
  if (!prefersReducedMotion) {
    gsap.fromTo('.availability-badge', { opacity: 0, y: 15 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out', delay: 0.1, clearProps: 'all' });
    gsap.fromTo('.hero-title', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', delay: 0.2, clearProps: 'all' });
    gsap.fromTo('.hero-role', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out', delay: 0.35, clearProps: 'all' });
    gsap.fromTo('.hero-desc', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out', delay: 0.45, clearProps: 'all' });
    gsap.fromTo('.area-chip', { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.45, stagger: 0.07, ease: 'back.out(1.5)', delay: 0.55, clearProps: 'all' });
    gsap.fromTo('.hero-actions .btn-primary, .hero-actions .btn-secondary', { opacity: 0, y: 15 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.1, ease: 'power2.out', delay: 0.65, clearProps: 'all' });
    gsap.fromTo('.avatar', { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.8, ease: 'back.out(1.7)', delay: 0.75, clearProps: 'all' });
    gsap.fromTo('.phone-mockup', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', delay: 0.4, clearProps: 'opacity' });
    gsap.fromTo('.saas-card', { opacity: 0, x: 30, scale: 0.9 }, { opacity: 1, x: 0, scale: 1, duration: 0.8, ease: 'back.out(1.4)', delay: 0.7, clearProps: 'all' });
  }

  // Animated Titles
  const titles = gsap.utils.toArray('.section-title, .project-title');
  if (!prefersReducedMotion) {
    titles.forEach((title: any) => {
      gsap.from(title, {
        scrollTrigger: {
          trigger: title,
          start: 'top 90%',
        },
        opacity: 0,
        x: -50,
        duration: 1,
        ease: 'power4.out'
      });
    });

    // Sobre Mim Visual Animation
    const sobreVisual = document.querySelector('.sobre-visual');
    if (sobreVisual) {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sobreVisual,
          start: 'top 82%',
        }
      });
      tl.from('.sobre-portrait-frame', { opacity: 0, scale: 0.92, y: 30, duration: 0.8, ease: 'power3.out', clearProps: 'all' })
        .from('.badge-top', { opacity: 0, x: 25, scale: 0.9, duration: 0.6, ease: 'back.out(1.5)', clearProps: 'all' }, '-=0.4')
        .from('.badge-bottom', { opacity: 0, x: -25, scale: 0.9, duration: 0.6, ease: 'back.out(1.5)', clearProps: 'all' }, '-=0.4')
        .from('.sobre-pillar-item', { opacity: 0, y: 15, duration: 0.5, stagger: 0.1, ease: 'power2.out', clearProps: 'all' }, '-=0.3');
    }
  }

  // Standard Section Fade Up (Excluindo hero-section para evitar animação duplicada com o on-load)
  const sections = gsap.utils.toArray('.animate-on-scroll:not(.hero-section):not(.experiencia-section):not(.footer-section)');
  sections.forEach((sec: any) => {
    gsap.from(sec, {
      scrollTrigger: {
        trigger: sec,
        start: 'top 85%',
      },
      opacity: 0,
      y: 80,
      duration: 1.2,
      ease: 'power3.out'
    });
  });

  // Staggered Grids (More pop and bounce)
  const grids = document.querySelectorAll('.solucoes-grid, .tech-grid, .porque-grid, .project-content');
  grids.forEach(grid => {
    const cards = grid.querySelectorAll('.stagger-in');
    if(cards.length > 0) {
      gsap.from(cards, {
        scrollTrigger: {
          trigger: grid,
          start: 'top 85%',
        },
        opacity: 0,
        y: 60,
        scale: 0.8,
        rotation: 2,
        duration: 0.8,
        stagger: 0.2,
        ease: 'back.out(2)'
      });
    }
  });

  // Parallax on images (Excluindo a foto do Sobre Mim para preservar o enquadramento perfeito sem faixa)
  gsap.utils.toArray('.phone-mockup:not(#saga-connect *), .laptop-mockup:not(#saga-connect *), .phone-mockup-small:not(#saga-connect *), .editable-image:not(.sobre-photo):not(#saga-connect *)').forEach((img: any) => {
    gsap.to(img, {
      scrollTrigger: {
        trigger: img,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 1
      },
      y: -80,
      ease: 'none'
    });
  });

    // --- Saga Connect NFC Micro-Animation ---
  const sagaSection = document.getElementById('saga-connect');
  if (sagaSection) {
    if (!prefersReducedMotion) {
      const sagaTl = gsap.timeline({
        scrollTrigger: {
          trigger: '#saga-connect',
          start: 'top 70%',
          toggleActions: 'play none none none'
        },
        repeat: -1,
        repeatDelay: 3.5
      });

      sagaTl
        // 1. Initial State: Screen 1 visible, Screen 2 hidden, keychain floating slightly higher
        .set('.saga-screen-initial', { opacity: 1, scale: 1, zIndex: 2 })
        .set('.saga-screen-points', { opacity: 0, scale: 0.96, zIndex: 3 })
        .set('.saga-keychain-wrap', { y: -35, rotate: -8, scale: 1.05 })
        .set('.saga-nfc-ripple', { opacity: 0, scale: 0.3 })

        // 2. Keychain approaches phone NFC sweetspot (top zone)
        .to('.saga-keychain-wrap', {
          y: 0,
          rotate: 0,
          scale: 1,
          duration: 1.2,
          ease: 'power2.out'
        }, '+=0.6')

        // 3. NFC Reading Reaction: wave pulse + phone glow
        .to('.saga-nfc-ripple', {
          opacity: 1,
          scale: 1,
          duration: 0.25,
          ease: 'power1.out'
        }, '-=0.1')
        .to('.saga-nfc-ripple', {
          opacity: 0,
          scale: 2.6,
          duration: 0.8,
          ease: 'power2.out'
        })
        .to('.saga-phone-frame', {
          boxShadow: '0 0 40px rgba(56, 189, 248, 0.7), 0 25px 60px -15px rgba(0, 0, 0, 0.9)',
          duration: 0.3,
          yoyo: true,
          repeat: 1
        }, '-=0.9')

        // 4. Screen transition: Crossfade to Points Screen (Image 1 from user)
        .to('.saga-screen-initial', {
          opacity: 0,
          scale: 0.96,
          duration: 0.6,
          ease: 'power2.inOut'
        }, '-=0.4')
        .to('.saga-screen-points', {
          opacity: 1,
          scale: 1,
          duration: 0.6,
          ease: 'power2.inOut'
        }, '-=0.6')

        // 5. Hold on points screen for user to appreciate (3.5s)
        .to({}, { duration: 3.5 })

        // 6. Return smoothly to initial state
        .to('.saga-keychain-wrap', {
          y: -35,
          rotate: -8,
          scale: 1.05,
          duration: 1.0,
          ease: 'power2.inOut'
        })
        .to('.saga-screen-points', {
          opacity: 0,
          scale: 0.96,
          duration: 0.5,
          ease: 'power2.inOut'
        }, '-=0.8')
        .to('.saga-screen-initial', {
          opacity: 1,
          scale: 1,
          duration: 0.5,
          ease: 'power2.inOut'
        }, '-=0.8');

      // Click on phone or keychain to replay / trigger
      const phoneFrame = document.querySelector('.saga-phone-frame');
      const keychainWrap = document.querySelector('.saga-keychain-wrap');
      [phoneFrame, keychainWrap].forEach(el => {
        if (el) {
          el.addEventListener('click', () => {
            sagaTl.restart();
          });
        }
      });
    } else {
      // Accessibility fallback
      gsap.set('.saga-screen-initial', { display: 'none' });
      gsap.set('.saga-screen-points', { opacity: 1, zIndex: 3 });
      gsap.set('.saga-keychain-wrap', { y: 0, rotate: 0, scale: 1 });
    }
  }

  // Footer Composition Fan-out
  const footerSec = document.querySelector('.footer-section');
  if (footerSec) {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: footerSec,
        start: 'top 75%',
      }
    });
    
    tl.from('.footer-title, .footer-top .tag', { opacity: 0, y: 30, duration: 0.6, stagger: 0.1, ease: 'power2.out' })
      .from('.footer-photo', { opacity: 0, scale: 0.8, duration: 0.6, ease: 'back.out(1.5)' }, "-=0.4")
      .from('.footer-card', { opacity: 0, x: -30, duration: 0.6, ease: 'power2.out' }, "-=0.4")
      .from('.phone-mockup-comp', { 
        opacity: 0, 
        y: 50, 
        rotation: 0, 
        scale: 0.8, 
        duration: 0.8, 
        stagger: 0.1, 
        ease: 'back.out(1.5)' 
      }, "-=0.2");
  }

  // Inject Dynamic Projects
  const dynamicContainer = document.getElementById('dynamic-projects-container');
  if (dynamicContainer) {
    const customProjects = JSON.parse(localStorage.getItem('custom_projects') || '[]');
    // Apenas projetos publicados são renderizados para utilizadores finais
    const publicProjects = customProjects.filter((p: any) => p.published !== false);
    let dynamicHTML = '';
    
    publicProjects.forEach((p: any) => {
      const featuresHtml = (p.features && Array.isArray(p.features) && p.features.length > 0)
        ? p.features.map((f: string) => `
          <div class="webdev-feature-item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
              <span>${f}</span>
          </div>`).join('')
        : (p.stat1Label ? `
          <div class="webdev-feature-item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
              <span>${p.stat1Label}: ${p.stat1Value || ''}</span>
          </div>` : '');

      const tagsHtml = (p.tags && Array.isArray(p.tags) && p.tags.length > 0)
        ? p.tags.map((t: string) => `<span class="webdev-tag-pill">${t}</span>`).join('')
        : '';

      const roleHtml = p.role ? `
        <div class="webdev-card-role" style="font-size: 0.9rem; color: #6b7280; margin-bottom: 1.25rem;">
            <strong style="color: #374151;" data-i18n-pt="Papel:" data-i18n-en="Role:">Papel:</strong>
            <span ${p.roleEn ? `data-i18n-pt="${p.role}" data-i18n-en="${p.roleEn}"` : ''}>${p.role}</span>
        </div>` : '';

      const actionHtml = p.url ? `
        <div class="webdev-card-actions">
            <a href="${p.url}" target="_blank" rel="noopener noreferrer" class="btn-primary webdev-action-btn">
                <span data-i18n-pt="Ver Projeto" data-i18n-en="View Project">Ver Projeto</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
            </a>
        </div>` : '';

      const laptopImg = p.laptopImg || 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=1974&auto=format&fit=crop';
      const phoneImg = p.phoneImg || 'https://images.unsplash.com/photo-1601598851547-4302969d0614?q=80&w=1964&auto=format&fit=crop';

      dynamicHTML += `
        <div class="webdev-project-card dyn-stagger">
            <div class="webdev-card-content">
                <div class="webdev-card-meta">
                    <span class="webdev-card-category" ${p.subtitleEn ? `data-i18n-pt="${p.subtitle}" data-i18n-en="${p.subtitleEn}"` : ''}>${p.subtitle || 'Solução Web'}</span>
                </div>
                <h4 class="webdev-card-title" ${p.titleEn ? `data-i18n-pt="${p.title}" data-i18n-en="${p.titleEn}"` : ''}>${p.title}</h4>
                <p class="webdev-card-desc" ${p.descEn ? `data-i18n-pt="${p.desc}" data-i18n-en="${p.descEn}"` : ''}>${p.desc}</p>
                ${roleHtml}
                ${featuresHtml ? `<div class="webdev-card-features">${featuresHtml}</div>` : ''}
                ${tagsHtml ? `<div class="webdev-card-tags">${tagsHtml}</div>` : ''}
                ${actionHtml}
            </div>

            <div class="webdev-card-visual">
                <div class="webdev-mockup-wrapper webdev-mockup-mauriccio">
                    <div class="laptop-mockup editable-image webdev-laptop" data-img-id="dyn-laptop-${p.id}" id="dyn-laptop-${p.id}" style="background-image: url('${laptopImg}'); cursor: pointer;" title="Clique para alterar a imagem"></div>
                    <div class="phone-mockup-small editable-image webdev-phone" data-img-id="dyn-phone-${p.id}" id="dyn-phone-${p.id}" style="background-image: url('${phoneImg}'); cursor: pointer;" title="Clique para alterar a imagem"></div>
                </div>
            </div>
        </div>
      `;
    });
    
    if (publicProjects.length > 0) {
      dynamicContainer.innerHTML = dynamicHTML;
    }

    // Attach click listeners to new editable images
    const newEditableImages = dynamicContainer.querySelectorAll('.editable-image');
    newEditableImages.forEach(el => {
      const elId = el.getAttribute('id');
      const savedImg = localStorage.getItem(`img_${elId}`);
      if (savedImg) {
        if (el.tagName.toLowerCase() === 'img') {
          (el as HTMLImageElement).src = savedImg;
        } else {
          (el as HTMLElement).style.backgroundImage = `url('${savedImg}')`;
        }
      }
      el.addEventListener('click', (e) => {
        e.preventDefault();
        if (!isLocalhost || !fileInput) return;
        currentEditingElement = el as HTMLElement;
        fileInput.click();
      });
    });

    // Initialize GSAP for injected dynamic elements
    const injectedCards = dynamicContainer.querySelectorAll('.dyn-stagger');
    if (injectedCards.length > 0) {
      gsap.from(injectedCards, {
        scrollTrigger: {
          trigger: dynamicContainer,
          start: 'top 85%',
        },
        opacity: 0,
        y: 30,
        duration: 0.6,
        stagger: 0.15,
        ease: 'power2.out'
      });
    }
    ScrollTrigger.refresh();
  }

  // --- GESTÃO DINÂMICA DE PROJETOS 3D (FABRICAÇÃO DIGITAL) ---
  const dynamic3DContainer = document.getElementById('dynamic-3d-projects-container');
  if (dynamic3DContainer) {
    const custom3DProjects = JSON.parse(localStorage.getItem('custom_3d_projects') || '[]');
    // Apenas projetos publicados são renderizados (projetos confidenciais/rascunhos permanecem ocultos)
    const public3DProjects = custom3DProjects.filter((p: any) => p.published !== false);
    
    if (public3DProjects.length > 0) {
      let dynamic3DHTML = '';
      public3DProjects.forEach((p: any) => {
        const photoUrl = p.photo || '/3d-raquel-ribeiro.jpg';
        const materialsHtml = p.materials ? `<li class="fabdig-spec-row"><span class="fabdig-spec-label" data-i18n-pt="Materiais" data-i18n-en="Materials">Materiais</span><span class="fabdig-spec-val">${p.materials}</span></li>` : '';
        const techHtml = p.tech ? `<li class="fabdig-spec-row"><span class="fabdig-spec-label" data-i18n-pt="Tecnologias" data-i18n-en="Technologies">Tecnologias</span><span class="fabdig-spec-val"><span class="fabdig-tech-tag">${p.tech}</span></span></li>` : '';
        const roleHtml = p.role ? `<li class="fabdig-spec-row"><span class="fabdig-spec-label" data-i18n-pt="Participação" data-i18n-en="Role">Participação</span><span class="fabdig-spec-val">${p.role}</span></li>` : '';
        const authHtml = p.authorship ? `<li class="fabdig-spec-row"><span class="fabdig-spec-label" data-i18n-pt="Autoria 3D" data-i18n-en="3D Authorship">Autoria 3D</span><span class="fabdig-spec-val">${p.authorship}</span></li>` : '';

        dynamic3DHTML += `
          <div class="fabdig-project-card dyn-3d-stagger">
              <div class="fabdig-photo-wrap" tabindex="0" role="button" aria-label="Ampliar fotografia do projeto ${p.title}">
                  <img src="${photoUrl}" alt="${p.title}" class="fabdig-photo editable-image" id="dyn-3d-${p.id}" />
                  <div class="fabdig-zoom-badge">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="11" y1="8" x2="11" y2="14"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg>
                      <span data-i18n-pt="Ampliar" data-i18n-en="Zoom">Ampliar</span>
                  </div>
              </div>
              <div class="fabdig-card-info">
                  <div class="fabdig-card-meta"><span class="fabdig-meta-tag" ${p.categoryEn ? `data-i18n-pt="${p.category}" data-i18n-en="${p.categoryEn}"` : ''}>${p.category || 'PRODUTO PERSONALIZADO'}</span></div>
                  <h4 class="fabdig-project-name" ${p.titleEn ? `data-i18n-pt="${p.title}" data-i18n-en="${p.titleEn}"` : ''}>${p.title}</h4>
                  <p class="fabdig-project-desc" ${p.descEn ? `data-i18n-pt="${p.desc}" data-i18n-en="${p.descEn}"` : ''}>${p.desc || ''}</p>
                  <ul class="fabdig-specs-box">
                      ${materialsHtml}
                      ${techHtml}
                      ${roleHtml}
                      ${authHtml}
                  </ul>
              </div>
          </div>
        `;
      });
      dynamic3DContainer.innerHTML = dynamic3DHTML;

      // Eventos de edição de imagem para os novos elementos dinâmicos 3D
      const new3DEditableImages = dynamic3DContainer.querySelectorAll('.editable-image');
      new3DEditableImages.forEach(el => {
        const elId = el.getAttribute('id');
        const savedImg = localStorage.getItem(`img_${elId}`);
        if (savedImg && el.tagName.toLowerCase() === 'img') {
          (el as HTMLImageElement).src = savedImg;
        }
        el.addEventListener('click', (e) => {
          e.preventDefault();
          if (!isLocalhost || !fileInput) return;
          currentEditingElement = el as HTMLElement;
          fileInput.click();
        });
      });

      // Animação GSAP
      const injected3DCards = dynamic3DContainer.querySelectorAll('.dyn-3d-stagger');
      if (injected3DCards.length > 0) {
        gsap.from(injected3DCards, {
          scrollTrigger: {
            trigger: dynamic3DContainer,
            start: 'top 85%',
          },
          opacity: 0,
          y: 30,
          duration: 0.6,
          stagger: 0.15,
          ease: 'power2.out'
        });
      }
      ScrollTrigger.refresh();
    }
  }

  // --- LIGHTBOX ACESSÍVEL PARA FABRICAÇÃO DIGITAL ---
  const fabdigLightbox = document.getElementById('fabdigLightbox') as HTMLElement;
  if (fabdigLightbox) {
    const lightboxImg = document.getElementById('fabdigLightboxImg') as HTMLImageElement;
    const lightboxTitle = document.getElementById('fabdigLightboxTitle');
    const lightboxSubtitle = document.getElementById('fabdigLightboxSubtitle');
    const lightboxClose = document.getElementById('fabdigLightboxClose');
    const lightboxPrev = document.getElementById('fabdigLightboxPrev');
    const lightboxNext = document.getElementById('fabdigLightboxNext');
    const lightboxBackdrop = fabdigLightbox.querySelector('.fabdig-lightbox-backdrop');

    let currentLightboxIndex = 0;
    let lastActiveTrigger: HTMLElement | null = null;
    let activeLightboxItems: Array<{ wrap: HTMLElement; src: string; title: string; subtitle: string }> = [];

    function getFabricacaoItems() {
      const wraps = Array.from(document.querySelectorAll('#fabricacao-digital .fabdig-photo-wrap'));
      return wraps.map(wrap => {
        const wrapEl = wrap as HTMLElement;
        const img = wrapEl.querySelector('img') as HTMLImageElement;
        let src = '';
        if (img && img.src) {
          src = img.src;
        } else {
          const bg = wrapEl.style.backgroundImage || window.getComputedStyle(wrapEl).backgroundImage;
          const match = bg.match(/url\(['"]?(.*?)['"]?\)/);
          if (match && match[1]) {
            src = match[1];
          }
        }
        const card = wrapEl.closest('.fabdig-project-card');
        const titleEl = card ? card.querySelector('.fabdig-card-name, .fabdig-card-title') : null;
        const catEl = card ? card.querySelector('.fabdig-card-category, .fabdig-card-meta') : null;
        return {
          wrap: wrapEl,
          src: src,
          title: titleEl ? titleEl.textContent?.trim() || '' : '',
          subtitle: catEl ? catEl.textContent?.trim() || '' : ''
        };
      });
    }

    function getExperienciaItems(contextGrid?: HTMLElement) {
      const parent = contextGrid || document.querySelector('#experiencia');
      if (!parent) return [];
      const thumbs = Array.from(parent.querySelectorAll('.exp-photo-thumb, .workshop-img'));
      return thumbs.map(thumb => {
        const thumbEl = thumb as HTMLElement;
        const img = (thumbEl.tagName === 'IMG' ? thumbEl : thumbEl.querySelector('img')) as HTMLImageElement;
        const caption = thumbEl.querySelector('.exp-thumb-caption');
        const card = thumbEl.closest('.experiencia-card, .workshop-card');
        const orgName = card ? card.querySelector('.exp-org-name, .workshop-tag') : null;
        const cardTitle = card ? card.querySelector('.workshop-card-title') : null;
        return {
          wrap: thumbEl,
          src: img ? img.src : '',
          title: caption ? caption.textContent?.trim() || '' : (cardTitle ? cardTitle.textContent?.trim() || '' : (thumbEl.getAttribute('title') || '')),
          subtitle: orgName ? orgName.textContent?.trim() || 'Experiência Profissional' : 'Experiência Profissional'
        };
      }).filter(item => item.src && !item.src.endsWith('/'));
    }

    function openLightboxWithItems(items: Array<{ wrap: HTMLElement; src: string; title: string; subtitle: string }>, index: number, trigger: HTMLElement) {
      if (!items.length) return;
      activeLightboxItems = items;
      currentLightboxIndex = (index + items.length) % items.length;
      lastActiveTrigger = trigger;

      const item = activeLightboxItems[currentLightboxIndex];
      if (lightboxImg) lightboxImg.src = item.src;
      if (lightboxTitle) lightboxTitle.textContent = item.title;
      if (lightboxSubtitle) lightboxSubtitle.textContent = item.subtitle;

      fabdigLightbox.classList.add('is-active');
      fabdigLightbox.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';

      lightboxClose?.focus();
    }

    function closeLightbox() {
      fabdigLightbox.classList.remove('is-active');
      fabdigLightbox.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lastActiveTrigger) {
        lastActiveTrigger.focus();
        lastActiveTrigger = null;
      }
    }

    function navigateLightbox(step: number) {
      if (!activeLightboxItems.length) return;
      currentLightboxIndex = (currentLightboxIndex + step + activeLightboxItems.length) % activeLightboxItems.length;
      const item = activeLightboxItems[currentLightboxIndex];
      if (lightboxImg) lightboxImg.src = item.src;
      if (lightboxTitle) lightboxTitle.textContent = item.title;
      if (lightboxSubtitle) lightboxSubtitle.textContent = item.subtitle;
    }

    // Delegação de clique para fotos (Fabricação Digital e Experiência Profissional)
    document.addEventListener('click', (e) => {
      // 1. Fabricação Digital
      const fabTarget = (e.target as HTMLElement).closest('.fabdig-photo-wrap') as HTMLElement;
      if (fabTarget) {
        const items = getFabricacaoItems();
        const idx = items.findIndex(item => item.wrap === fabTarget);
        if (idx !== -1) {
          openLightboxWithItems(items, idx, fabTarget);
          return;
        }
      }

      // 2. Experiência Profissional (FabLab, Saga Future, Workshops)
      const expTarget = (e.target as HTMLElement).closest('.exp-photo-thumb, .workshop-media') as HTMLElement;
      if (expTarget) {
        const grid = expTarget.closest('.exp-photos-grid, .workshop-card') as HTMLElement;
        const items = getExperienciaItems(grid);
        const idx = items.findIndex(item => item.wrap === expTarget || item.wrap.contains(expTarget));
        if (idx !== -1) {
          openLightboxWithItems(items, idx, expTarget);
        } else if (items.length > 0) {
          openLightboxWithItems(items, 0, expTarget);
        }
      }
    });

    // Teclado (Enter / Espaço)
    document.addEventListener('keydown', (e) => {
      const activeEl = document.activeElement as HTMLElement;
      if (activeEl && (activeEl.classList.contains('fabdig-photo-wrap') || activeEl.classList.contains('exp-photo-thumb'))) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (activeEl.classList.contains('fabdig-photo-wrap')) {
            const items = getFabricacaoItems();
            const idx = items.findIndex(item => item.wrap === activeEl);
            if (idx !== -1) openLightboxWithItems(items, idx, activeEl);
          } else {
            const grid = activeEl.closest('.exp-photos-grid') as HTMLElement;
            const items = getExperienciaItems(grid);
            const idx = items.findIndex(item => item.wrap === activeEl);
            if (idx !== -1) openLightboxWithItems(items, idx, activeEl);
          }
        }
      }
    });

    // Controles do Lightbox
    lightboxClose?.addEventListener('click', closeLightbox);
    lightboxBackdrop?.addEventListener('click', closeLightbox);
    lightboxPrev?.addEventListener('click', () => navigateLightbox(-1));
    lightboxNext?.addEventListener('click', () => navigateLightbox(1));

    // Teclado com lightbox aberto (Escape, ArrowLeft, ArrowRight)
    window.addEventListener('keydown', (e) => {
      if (!fabdigLightbox.classList.contains('is-active')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        navigateLightbox(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        navigateLightbox(1);
      }
    });
  }


  console.log('Portfólio carregado e animado com GSAP! Podes clicar em qualquer imagem/mockup para a alterar.');

  // --- Exportador Local Flutuante ---
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.hostname.startsWith('192.168.')) {
    const toolbar = document.createElement('div');
    toolbar.style.position = 'fixed';
    toolbar.style.bottom = '20px';
    toolbar.style.right = '20px';
    toolbar.style.backgroundColor = '#1f2937';
    toolbar.style.padding = '15px';
    toolbar.style.borderRadius = '12px';
    toolbar.style.boxShadow = '0 10px 25px rgba(0,0,0,0.3)';
    toolbar.style.zIndex = '99999';
    toolbar.style.display = 'flex';
    toolbar.style.gap = '10px';
    toolbar.style.alignItems = 'center';

    const exportBtn = document.createElement('button');
    exportBtn.innerText = 'Guardar & Exportar HTML';
    exportBtn.style.backgroundColor = '#10b981';
    exportBtn.style.color = 'white';
    exportBtn.style.border = 'none';
    exportBtn.style.padding = '10px 15px';
    exportBtn.style.borderRadius = '6px';
    exportBtn.style.cursor = 'pointer';
    exportBtn.style.fontWeight = 'bold';

    const adminBtn = document.createElement('a');
    adminBtn.innerText = 'Projetos';
    adminBtn.href = '/admin.html';
    adminBtn.style.backgroundColor = '#4b5563';
    adminBtn.style.color = 'white';
    adminBtn.style.textDecoration = 'none';
    adminBtn.style.padding = '10px 15px';
    adminBtn.style.borderRadius = '6px';
    adminBtn.style.fontSize = '0.9rem';

    toolbar.appendChild(adminBtn);
    toolbar.appendChild(exportBtn);
    document.body.appendChild(toolbar);

    exportBtn.addEventListener('click', async () => {
      exportBtn.innerText = 'A processar...';
      try {
        const res = await fetch('/index.html?t=' + Date.now());
        const htmlText = await res.text();
        
        const parser = new DOMParser();
        const doc = parser.parseFromString(htmlText, 'text/html');

        // Limpar scripts injetados pelo Vite em dev
        const scripts = doc.querySelectorAll('script');
        scripts.forEach(script => {
          const src = script.getAttribute('src');
          if (src && (src.includes('@vite') || src.includes('react-refresh'))) {
            script.remove();
          }
        });

        // 1. Injetar Projetos Dinâmicos - APENAS PUBLICADOS (Projetos confidenciais são protegidos)
        const customProjects = JSON.parse(localStorage.getItem('custom_projects') || '[]');
        const publicProjects = customProjects.filter((p: any) => p.published !== false);

        if (publicProjects.length > 0) {
            let dynamicHTML = '';
            publicProjects.forEach((p: any) => {
                const featuresHtml = (p.features && Array.isArray(p.features) && p.features.length > 0)
                  ? p.features.map((f: string) => `
                    <div class="webdev-feature-item">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                        <span>${f}</span>
                    </div>`).join('')
                  : '';

                const tagsHtml = (p.tags && Array.isArray(p.tags) && p.tags.length > 0)
                  ? p.tags.map((t: string) => `<span class="webdev-tag-pill">${t}</span>`).join('')
                  : '';

                const roleHtml = p.role ? `
                  <div class="webdev-card-role" style="font-size: 0.9rem; color: #6b7280; margin-bottom: 1.25rem;">
                      <strong style="color: #374151;" data-i18n-pt="Papel:" data-i18n-en="Role:">Papel:</strong>
                      <span ${p.roleEn ? `data-i18n-pt="${p.role}" data-i18n-en="${p.roleEn}"` : ''}>${p.role}</span>
                  </div>` : '';

                const actionHtml = p.url ? `
                  <div class="webdev-card-actions">
                      <a href="${p.url}" target="_blank" rel="noopener noreferrer" class="btn-primary webdev-action-btn">
                          <span data-i18n-pt="Ver Projeto" data-i18n-en="View Project">Ver Projeto</span>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                      </a>
                  </div>` : '';

                const laptopImg = p.laptopImg || 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=1974&auto=format&fit=crop';
                const phoneImg = p.phoneImg || 'https://images.unsplash.com/photo-1601598851547-4302969d0614?q=80&w=1964&auto=format&fit=crop';

                dynamicHTML += `
                <div class="webdev-project-card dyn-stagger">
                    <div class="webdev-card-content">
                        <div class="webdev-card-meta">
                            <span class="webdev-card-category" ${p.subtitleEn ? `data-i18n-pt="${p.subtitle}" data-i18n-en="${p.subtitleEn}"` : ''}>${p.subtitle || 'Solução Web'}</span>
                        </div>
                        <h4 class="webdev-card-title" ${p.titleEn ? `data-i18n-pt="${p.title}" data-i18n-en="${p.titleEn}"` : ''}>${p.title}</h4>
                        <p class="webdev-card-desc" ${p.descEn ? `data-i18n-pt="${p.desc}" data-i18n-en="${p.descEn}"` : ''}>${p.desc}</p>
                        ${roleHtml}
                        ${featuresHtml ? `<div class="webdev-card-features">${featuresHtml}</div>` : ''}
                        ${tagsHtml ? `<div class="webdev-card-tags">${tagsHtml}</div>` : ''}
                        ${actionHtml}
                    </div>

                    <div class="webdev-card-visual">
                        <div class="webdev-mockup-wrapper webdev-mockup-mauriccio">
                            <div class="laptop-mockup editable-image webdev-laptop" data-img-id="dyn-laptop-${p.id}" id="dyn-laptop-${p.id}" style="background-image: url('${laptopImg}'); cursor: pointer;" title="Clique para alterar a imagem"></div>
                            <div class="phone-mockup-small editable-image webdev-phone" data-img-id="dyn-phone-${p.id}" id="dyn-phone-${p.id}" style="background-image: url('${phoneImg}'); cursor: pointer;" title="Clique para alterar a imagem"></div>
                        </div>
                    </div>
                </div>
                `;
            });
            const dynamicContainer = doc.getElementById('dynamic-projects-container');
            if (dynamicContainer) {
                dynamicContainer.innerHTML = dynamicHTML;
            }
        }

        // 1.1 Injetar Projetos 3D Dinâmicos - APENAS PUBLICADOS
        const custom3DProjects = JSON.parse(localStorage.getItem('custom_3d_projects') || '[]');
        const public3DProjects = custom3DProjects.filter((p: any) => p.published !== false);

        if (public3DProjects.length > 0) {
            let dynamic3DHTML = '';
            public3DProjects.forEach((p: any) => {
                const photoUrl = p.photo || '/3d-raquel-ribeiro.jpg';
                const materialsHtml = p.materials ? `<li class="fabdig-spec-row"><span class="fabdig-spec-label" data-i18n-pt="Materiais" data-i18n-en="Materials">Materiais</span><span class="fabdig-spec-val">${p.materials}</span></li>` : '';
                const techHtml = p.tech ? `<li class="fabdig-spec-row"><span class="fabdig-spec-label" data-i18n-pt="Tecnologias" data-i18n-en="Technologies">Tecnologias</span><span class="fabdig-spec-val"><span class="fabdig-tech-tag">${p.tech}</span></span></li>` : '';
                const roleHtml = p.role ? `<li class="fabdig-spec-row"><span class="fabdig-spec-label" data-i18n-pt="Participação" data-i18n-en="Role">Participação</span><span class="fabdig-spec-val">${p.role}</span></li>` : '';
                const authHtml = p.authorship ? `<li class="fabdig-spec-row"><span class="fabdig-spec-label" data-i18n-pt="Autoria 3D" data-i18n-en="3D Authorship">Autoria 3D</span><span class="fabdig-spec-val">${p.authorship}</span></li>` : '';

                dynamic3DHTML += `
                    <div class="fabdig-project-card">
                        <div class="fabdig-photo-wrap" tabindex="0" role="button" aria-label="Ampliar fotografia do projeto ${p.title}">
                            <img src="${photoUrl}" alt="${p.title}" class="fabdig-photo editable-image" id="dyn-3d-${p.id}" />
                            <div class="fabdig-zoom-badge">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="11" y1="8" x2="11" y2="14"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg>
                                <span data-i18n-pt="Ampliar" data-i18n-en="Zoom">Ampliar</span>
                            </div>
                        </div>
                        <div class="fabdig-card-info">
                            <div class="fabdig-card-meta"><span class="fabdig-meta-tag" ${p.categoryEn ? `data-i18n-pt="${p.category}" data-i18n-en="${p.categoryEn}"` : ''}>${p.category || 'PRODUTO PERSONALIZADO'}</span>
                            <h4 class="fabdig-card-name" ${p.titleEn ? `data-i18n-pt="${p.title}" data-i18n-en="${p.titleEn}"` : ''}>${p.title}</h4>
                            <p class="fabdig-project-desc" ${p.descEn ? `data-i18n-pt="${p.desc}" data-i18n-en="${p.descEn}"` : ''}>${p.desc || ''}</p>
                            <ul class="fabdig-specs-box">
                                ${materialsHtml}
                                ${techHtml}
                                ${roleHtml}
                                ${authHtml}
                            </ul>
                        </div>
                    </div>
                `;
            });
            const dynamic3DContainer = doc.getElementById('dynamic-3d-projects-container');
            if (dynamic3DContainer) {
                dynamic3DContainer.innerHTML = dynamic3DHTML;
            }

            // 1.2 Injetar Configurações de Experiência Profissional
            const expData = JSON.parse(localStorage.getItem('custom_experience') || '{}');
            if (expData.fablabRole) {
                const rEl = doc.getElementById('fablab-role');
                if (rEl) rEl.textContent = expData.fablabRole;
            }
            if (expData.fablabDate) {
                const dEl = doc.getElementById('fablab-date');
                const dTxt = doc.getElementById('fablab-date-text');
                if (dEl && dTxt) {
                    dTxt.textContent = expData.fablabDate;
                    dEl.style.display = 'flex';
                }
            }
            if (expData.sagaDate) {
                const sEl = doc.getElementById('sagafuture-date');
                const sTxt = doc.getElementById('sagafuture-date-text');
                if (sEl && sTxt) {
                    sTxt.textContent = expData.sagaDate;
                    sEl.style.display = 'flex';
                }
            }

            const savedWorkshops = JSON.parse(localStorage.getItem('custom_workshops') || '[]');
            const wsDyn = doc.getElementById('dynamic-workshops-container');
            if (wsDyn && savedWorkshops.length > 0) {
                wsDyn.innerHTML = savedWorkshops.map((w: any) => `
                    <div class="workshop-card" style="margin-top: 2rem;">
                        ${w.photo ? `
                        <div class="workshop-media">
                            <img src="${w.photo}" alt="${w.title}" class="workshop-img" />
                        </div>` : ''}
                        <div class="workshop-content" style="${!w.photo ? 'grid-column: span 2;' : ''}">
                            <div class="workshop-meta">
                                <span class="workshop-tag">${w.org}</span>
                                <span class="workshop-badge-presencial">${w.date}</span>
                            </div>
                            <h4 class="workshop-card-title">${w.title}</h4>
                            ${w.desc ? `<p class="workshop-card-desc">${w.desc}</p>` : ''}
                            ${w.role ? `<div class="workshop-role-box"><span class="workshop-role-label">Participação:</span> <span class="workshop-role-val">${w.role}</span></div>` : ''}
                            ${w.link ? `
                            <div class="workshop-link-box">
                                <a href="${w.link}" target="_blank" rel="noopener noreferrer" class="workshop-official-link">
                                    <span>Ver publicação oficial</span>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                                </a>
                            </div>` : ''}
                        </div>
                    </div>
                `).join('');
            }
            // Formação & Certificações (Etapa 8 - Oculta se não houver dados)
            const savedEducation = JSON.parse(localStorage.getItem('custom_education') || '[]');
            const formacaoSub = doc.getElementById('formacao-subsection');
            const formacaoGrid = doc.getElementById('formacao-grid-container');
            if (formacaoSub && formacaoGrid) {
                if (savedEducation.length > 0) {
                    formacaoSub.style.display = 'block';
                    formacaoGrid.innerHTML = savedEducation.map((ed: any) => `
                      <div class="formacao-card">
                          <div style="font-size: 0.75rem; font-weight: 700; color: #9333ea; text-transform: uppercase; margin-bottom: 0.35rem;">${ed.type || 'Certificação'} • ${ed.date || ''}</div>
                          <h4 style="font-size: 1.15rem; font-weight: 800; color: #111827; margin: 0 0 0.35rem 0;">${ed.title}</h4>
                          <div style="font-size: 0.9rem; color: #4b5563; margin-bottom: 0.5rem;">${ed.institution || ''}</div>
                          ${ed.link ? `<a href="${ed.link}" target="_blank" rel="noopener noreferrer" style="font-size: 0.82rem; color: #9333ea; font-weight: 600; text-decoration: none;">Ver credencial / certificado →</a>` : ''}
                      </div>
                    `).join('');
                } else {
                    formacaoSub.style.display = 'none';
                }
            }
        }

        // 2. Injetar Links
        const savedLinks = JSON.parse(localStorage.getItem('savedLinks') || '{}');
        Object.keys(savedLinks).forEach(id => {
            const el = doc.getElementById(id);
            if (el) {
                if (savedLinks[id].text) el.innerText = savedLinks[id].text;
                if (savedLinks[id].href) el.setAttribute('href', savedLinks[id].href);
            }
        });

        // 3. Injetar Imagens
        const editableImages = doc.querySelectorAll('.avatar, .phone-mockup, .phone-mockup-small, .laptop-mockup, .footer-photo, .floating-graphic, .phone-mockup-large, .phone-mockup-comp, .editable-image');
        
        editableImages.forEach((el) => {
            let elId = el.getAttribute('data-img-id') || el.getAttribute('id');
            const savedImg = localStorage.getItem(`img_${elId}`);
            if (savedImg) {
                if (el.tagName.toLowerCase() === 'img') {
                    el.setAttribute('src', savedImg);
                } else {
                    (el as HTMLElement).style.backgroundImage = `url('${savedImg}')`;
                }
            }
        });

        const finalHTML = "<!DOCTYPE html>\n" + doc.documentElement.outerHTML;
        
        const blob = new Blob([finalHTML], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'index.html';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        exportBtn.innerText = '✅ Exportado!';
        setTimeout(() => { exportBtn.innerText = 'Guardar & Exportar HTML'; }, 3000);
      } catch (err) {
        console.error(err);
        alert('Erro ao exportar o código.');
        exportBtn.innerText = '❌ Erro';
      }
    });
  }
  
  // --- ScrollSpy: highlight active links com precisão determinística ---
  const navLinks = document.querySelectorAll<HTMLAnchorElement>('.desktop-nav a[href^="#"], .fullscreen-menu a[href^="#"]');
  const trackedSections = Array.from(document.querySelectorAll<HTMLElement>('header[id], section[id], footer[id]'));
  
  if (trackedSections.length > 0 && navLinks.length > 0) {
    let ticking = false;

    function updateScrollSpy() {
      const scrollY = window.pageYOffset || document.documentElement.scrollTop;
      const windowBottom = scrollY + window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;
      
      let currentActiveId = '';

      if (windowBottom >= docHeight - 60) {
        currentActiveId = 'contacto';
      } else if (scrollY < 100) {
        currentActiveId = 'hero';
      } else {
        // Deteção precisa baseada em getBoundingClientRect():
        // A secção ativa é aquela cujo topo está acima do ponto de leitura (200px) e cujo fundo ainda ultrapassa esse ponto.
        for (let i = 0; i < trackedSections.length; i++) {
          const sec = trackedSections[i];
          const rect = sec.getBoundingClientRect();
          if (rect.top <= 220 && rect.bottom > 220) {
            currentActiveId = sec.getAttribute('id') || '';
            break;
          }
        }
      }

      if (currentActiveId) {
        navLinks.forEach(link => {
          const href = link.getAttribute('href');
          if (href === `#${currentActiveId}`) {
            link.classList.add('active-link');
          } else {
            link.classList.remove('active-link');
          }
        });
      }
      ticking = false;
    }

    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(updateScrollSpy);
        ticking = true;
      }
    }, { passive: true });

    window.addEventListener('resize', () => {
      if (!ticking) {
        window.requestAnimationFrame(updateScrollSpy);
        ticking = true;
      }
    }, { passive: true });

    setTimeout(updateScrollSpy, 250);

    // --- CARREGAMENTO DE EXPERIÊNCIA & WORKSHOPS (ETAPA 7) ---
    const expData = JSON.parse(localStorage.getItem('custom_experience') || '{}');
    if (expData.fablabRole) {
      const rEl = document.getElementById('fablab-role');
      if (rEl) rEl.textContent = expData.fablabRole;
    }
    if (expData.fablabDate) {
      const dEl = document.getElementById('fablab-date');
      const dTxt = document.getElementById('fablab-date-text');
      if (dEl && dTxt) {
        dTxt.textContent = expData.fablabDate;
        dEl.style.display = 'flex';
      }
    }
    if (expData.sagaDate) {
      const sEl = document.getElementById('sagafuture-date');
      const sTxt = document.getElementById('sagafuture-date-text');
      if (sEl && sTxt) {
        sTxt.textContent = expData.sagaDate;
        sEl.style.display = 'flex';
      }
    }

    // Workshops (Etapa 7)
    const savedWorkshops = JSON.parse(localStorage.getItem('custom_workshops') || '[]');
    const wsDyn = document.getElementById('dynamic-workshops-container');
    if (wsDyn && savedWorkshops.length > 0) {
      wsDyn.innerHTML = savedWorkshops.map((w: any) => `
        <div class="workshop-card" style="margin-top: 2rem;">
            ${w.photo ? `
            <div class="workshop-media">
                <img src="${w.photo}" alt="${w.title}" class="workshop-img" />
            </div>` : ''}
            <div class="workshop-content" style="${!w.photo ? 'grid-column: span 2;' : ''}">
                <div class="workshop-meta">
                    <span class="workshop-tag">${w.org}</span>
                    <span class="workshop-badge-presencial">${w.date}</span>
                </div>
                <h4 class="workshop-card-title">${w.title}</h4>
                ${w.desc ? `<p class="workshop-card-desc">${w.desc}</p>` : ''}
                ${w.role ? `<div class="workshop-role-box"><span class="workshop-role-label">Participação:</span> <span class="workshop-role-val">${w.role}</span></div>` : ''}
                ${w.link ? `
                <div class="workshop-link-box">
                    <a href="${w.link}" target="_blank" rel="noopener noreferrer" class="workshop-official-link">
                        <span>Ver publicação oficial</span>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                    </a>
                </div>` : ''}
            </div>
        </div>
      `).join('');
    }

    // Galeria Saga Future (oculta enquanto não houver fotografias reais confirmadas)
    const sagaGallery = document.getElementById('sagafuture-photos-container');
    if (sagaGallery) {
      const sagaPhotos = ['exp-img-saga-1', 'exp-img-saga-2', 'exp-img-saga-3'];
      let hasRealPhoto = false;
      sagaPhotos.forEach(id => {
        const saved = localStorage.getItem(`img_${id}`);
        const el = document.getElementById(id);
        const img = el?.querySelector('img');
        if (saved) {
          hasRealPhoto = true;
          if (img) img.src = saved;
        } else if (img && img.src && !img.src.endsWith('/') && !img.src.includes(window.location.pathname)) {
          hasRealPhoto = true;
        }
      });
      sagaGallery.style.display = hasRealPhoto ? 'block' : 'none';
    }

    // Formação & Certificações (Etapa 8 - Oculta se não houver dados reais)
    const savedEducation = JSON.parse(localStorage.getItem('custom_education') || '[]');
    const formacaoSub = document.getElementById('formacao-subsection');
    const formacaoGrid = document.getElementById('formacao-grid-container');
    if (formacaoSub && formacaoGrid) {
      if (savedEducation.length > 0) {
        formacaoSub.style.display = 'block';
        formacaoGrid.innerHTML = savedEducation.map((ed: any) => `
          <div class="formacao-card">
              <div style="font-size: 0.75rem; font-weight: 700; color: #9333ea; text-transform: uppercase; margin-bottom: 0.35rem;">${ed.type || 'Certificação'} • ${ed.date || ''}</div>
              <h4 style="font-size: 1.15rem; font-weight: 800; color: #111827; margin: 0 0 0.35rem 0;">${ed.title}</h4>
              <div style="font-size: 0.9rem; color: #4b5563; margin-bottom: 0.5rem;">${ed.institution || ''}</div>
              ${ed.link ? `<a href="${ed.link}" target="_blank" rel="noopener noreferrer" style="font-size: 0.82rem; color: #9333ea; font-weight: 600; text-decoration: none;">Ver credencial / certificado →</a>` : ''}
          </div>
        `).join('');
      } else {
        formacaoSub.style.display = 'none';
      }
    }

    // --- Dynamic Year no Footer (Etapa 9) ---
    const yearEl = document.getElementById('currentYear');
    if (yearEl) {
      yearEl.textContent = new Date().getFullYear().toString();
    }

    // --- Smooth Scroll para o topo (Footer) ---
    const topBtn = document.querySelector('.site-footer-top-btn');
    if (topBtn) {
      topBtn.addEventListener('click', (e) => {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

  }
}
