/*
 * Assistente de criação: passos, painel da ficha ao vivo e exportação.
 * Só JavaScript clássico, para abrir o index.html direto do disco.
 */
(function () {
  'use strict';
  const G = window.GHANOR;
  const R = G.regras;
  const D = G.dados;
  const CHAVE = 'ghanor-fichas:estado';

  // ---------- utilidades ----------
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sinal = (n) => (n == null ? '—' : R.sinal(n));
  const dec = (n) => String(Math.round((Number(n) || 0) * 100) / 100).replace('.', ',').replace('-', '–');
  const pp = (n) => (Math.round((Number(n) || 0) * 10) / 10).toLocaleString('pt-BR', { maximumFractionDigits: 1 }).replace('-', '–') + ' PP';
  const porNome = (a, b) => a.nome.localeCompare(b.nome, 'pt');
  const nomePer = (id) => R.nomePericia(id);
  const comDB = () => !!estado.fontes.db;

  // Ícones Kubai Line (linha 2, variante line-duo): cor escura = currentColor, clara = --ic-claro (css/estilo.css).
  // Kubai Icons (c) 2026 Kubai087 e colaboradores, licença MIT: assets/LICENSE-kubai-icons.txt.
  const IC = {
    check: '<path d="M4 11.785L9.617 17.402L20 5.998" fill="none" stroke="currentColor" stroke-width="2"/>', // check
    alerta: '<path d="M12 7.5L12 10.8" fill="none" class="cl-s" stroke-width="2"/><path d="M10.4 14.9A1.6 1.6 0 1 1 13.6 14.9A1.6 1.6 0 1 1 10.4 14.9Z" class="cl-f"/><path d="M8.126 7.142C9.725 4.436 10.573 3 12 3C13.427 3 14.275 4.436 15.874 7.142L18.869 12.211C20.525 15.013 21.391 16.478 20.671 17.739C19.952 19 18.25 19 14.995 19L9.005 19C5.75 19 4.048 19 3.329 17.739C2.609 16.478 3.475 15.013 5.131 12.211Z" fill="none" stroke="currentColor" stroke-width="2"/>', // triangle-alert
    info: '<path d="M10.4 7.25A1.6 1.6 0 1 1 13.6 7.25A1.6 1.6 0 1 1 10.4 7.25Z" class="cl-f"/><path d="M12 11.5L12 17.5" fill="none" class="cl-s" stroke-width="2"/><path d="M3 12A9 9 0 1 1 21 12A9 9 0 1 1 3 12Z" fill="none" stroke="currentColor" stroke-width="2"/>', // info
    dado: '<path d="M6.9 8.5A1.6 1.6 0 1 1 10.1 8.5A1.6 1.6 0 1 1 6.9 8.5Z" class="cl-f"/><path d="M13.9 8.5A1.6 1.6 0 1 1 17.1 8.5A1.6 1.6 0 1 1 13.9 8.5Z" class="cl-f"/><path d="M10.4 12A1.6 1.6 0 1 1 13.6 12A1.6 1.6 0 1 1 10.4 12Z" class="cl-f"/><path d="M6.9 15.5A1.6 1.6 0 1 1 10.1 15.5A1.6 1.6 0 1 1 6.9 15.5Z" class="cl-f"/><path d="M13.9 15.5A1.6 1.6 0 1 1 17.1 15.5A1.6 1.6 0 1 1 13.9 15.5Z" class="cl-f"/><path d="M4 10.3C4 7.7 4 6.05 5.025 5.025C6.05 4 7.7 4 10.3 4L13.7 4C16.3 4 17.95 4 18.975 5.025C20 6.05 20 7.7 20 10.3L20 13.7C20 16.3 20 17.95 18.975 18.975C17.95 20 16.3 20 13.7 20L10.3 20C7.7 20 6.05 20 5.025 18.975C4 17.95 4 16.3 4 13.7Z" fill="none" stroke="currentColor" stroke-width="2"/>', // dice
    baixar: '<path d="M12 4L12 15.6" fill="none" class="cl-s" stroke-width="2"/><path d="M7 10.6L12 15.6L17 10.6" fill="none" class="cl-s" stroke-width="2"/><path d="M4 14.25V17.25A2.75 2.75 0 0 0 6.75 20H17.25A2.75 2.75 0 0 0 20 17.25V14.25" fill="none" stroke="currentColor" stroke-width="2"/>', // download
    abrir: '<path d="M3 7.7C3 6.585 3 5.879 3.439 5.439C3.879 5 4.585 5 5.7 5L7.923 5C8.45 5 8.825 5 9.123 5.151C9.422 5.302 9.643 5.605 9.955 6.03L10.915 7.338C11.115 7.611 11.257 7.806 11.449 7.903C11.641 8 11.882 8 12.221 8L15.4 8C16.886 8 17.828 8 18.414 8.586C19 9.172 19 10.114 19 11.6L19 12L19.219 12C19.954 12 20.392 12 20.633 12.297C20.873 12.594 20.781 13.023 20.627 13.742L20.034 16.51C19.813 17.538 19.667 18.222 19.185 18.611C18.704 19 18.005 19 16.953 19L8.4 19C6.171 19 4.757 19 3.879 18.121C3 17.243 3 15.829 3 13.6Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M19 12H7.5L6 19" fill="none" stroke="currentColor" stroke-width="2"/>', // folder-open
    salvar: '<defs><mask id="save-c1-0" maskUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36"><rect x="-6" y="-6" width="36" height="36" fill="#fff"/><path d="M4 9.4C4 7.171 4 5.757 4.879 4.879C5.757 4 7.171 4 9.4 4L15.605 4C15.975 4 16.242 4 16.462 4.091C16.683 4.183 16.872 4.372 17.133 4.633L19.367 6.867C19.628 7.128 19.817 7.317 19.909 7.538C20 7.758 20 8.025 20 8.395L20 14.6C20 16.829 20 18.243 19.121 19.121C18.243 20 16.829 20 14.6 20L9.4 20C7.171 20 5.757 20 4.879 19.121C4 18.243 4 16.829 4 14.6Z" fill="none" stroke="#000" stroke-width="4.5"/><path d="M4 9.4C4 7.171 4 5.757 4.879 4.879C5.757 4 7.171 4 9.4 4L15.605 4C15.975 4 16.242 4 16.462 4.091C16.683 4.183 16.872 4.372 17.133 4.633L19.367 6.867C19.628 7.128 19.817 7.317 19.909 7.538C20 7.758 20 8.025 20 8.395L20 14.6C20 16.829 20 18.243 19.121 19.121C18.243 20 16.829 20 14.6 20L9.4 20C7.171 20 5.757 20 4.879 19.121C4 18.243 4 16.829 4 14.6Z" fill="#fff" fill-rule="evenodd"/></mask><mask id="save-c2-0" maskUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36"><rect x="-6" y="-6" width="36" height="36" fill="#fff"/><path d="M4 9.4C4 7.171 4 5.757 4.879 4.879C5.757 4 7.171 4 9.4 4L15.605 4C15.975 4 16.242 4 16.462 4.091C16.683 4.183 16.872 4.372 17.133 4.633L19.367 6.867C19.628 7.128 19.817 7.317 19.909 7.538C20 7.758 20 8.025 20 8.395L20 14.6C20 16.829 20 18.243 19.121 19.121C18.243 20 16.829 20 14.6 20L9.4 20C7.171 20 5.757 20 4.879 19.121C4 18.243 4 16.829 4 14.6Z" fill="none" stroke="#000" stroke-width="4.5"/><path d="M4 9.4C4 7.171 4 5.757 4.879 4.879C5.757 4 7.171 4 9.4 4L15.605 4C15.975 4 16.242 4 16.462 4.091C16.683 4.183 16.872 4.372 17.133 4.633L19.367 6.867C19.628 7.128 19.817 7.317 19.909 7.538C20 7.758 20 8.025 20 8.395L20 14.6C20 16.829 20 18.243 19.121 19.121C18.243 20 16.829 20 14.6 20L9.4 20C7.171 20 5.757 20 4.879 19.121C4 18.243 4 16.829 4 14.6Z" fill="#fff" fill-rule="evenodd"/></mask></defs><g mask="url(#save-c1-0)"><path d="M8 4V7A1 1 0 0 0 9 8H14A1 1 0 0 0 15 7V4" fill="none" class="cl-s" stroke-width="2"/></g><g mask="url(#save-c2-0)"><path d="M8 20V15A1 1 0 0 1 9 14H15A1 1 0 0 1 16 15V20" fill="none" class="cl-s" stroke-width="2"/></g><path d="M4 9.4C4 7.171 4 5.757 4.879 4.879C5.757 4 7.171 4 9.4 4L15.605 4C15.975 4 16.242 4 16.462 4.091C16.683 4.183 16.872 4.372 17.133 4.633L19.367 6.867C19.628 7.128 19.817 7.317 19.909 7.538C20 7.758 20 8.025 20 8.395L20 14.6C20 16.829 20 18.243 19.121 19.121C18.243 20 16.829 20 14.6 20L9.4 20C7.171 20 5.757 20 4.879 19.121C4 18.243 4 16.829 4 14.6Z" fill="none" stroke="currentColor" stroke-width="2"/>', // save
    novo: '<path d="M9 8L15 8" fill="none" class="cl-s" stroke-width="2"/><path d="M9 12L13.75 12" fill="none" class="cl-s" stroke-width="2"/><path d="M10.4 21C8.171 21 6.757 21 5.879 20.121C5 19.243 5 17.829 5 15.6L5 8.4C5 6.171 5 4.757 5.879 3.879C6.757 3 8.171 3 10.4 3L13.6 3C15.829 3 17.243 3 18.121 3.879C19 4.757 19 6.171 19 8.4L19 12.75" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 15L16 21M13 18L19 18" fill="none" stroke="currentColor" stroke-width="2"/>', // file-plus
    mais: '<path d="M12 4L12 20M4 12L20 12" fill="none" stroke="currentColor" stroke-width="2"/>', // plus
    menos: '<path d="M4 12L20 12" fill="none" stroke="currentColor" stroke-width="2"/>', // minus
    x: '<path d="M6 6L18 18M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2"/>', // x
    direita: '<path d="M3.3 12L19.3 12M14.3 7L19.3 12L14.3 17" fill="none" stroke="currentColor" stroke-width="2"/>', // arrow-right
    esquerda: '<path d="M20.7 12L4.7 12M9.7 17L4.7 12L9.7 7" fill="none" stroke="currentColor" stroke-width="2"/>', // arrow-left
    busca: '<path d="M4 10A6 6 0 1 1 16 10A6 6 0 1 1 4 10Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14.243 14.243L20 20" fill="none" stroke="currentColor" stroke-width="2"/>', // search
    pergunta: '<path d="M9.585 8.453A2.5 2.5 0 1 1 12 11.6V12.8" fill="none" class="cl-s" stroke-width="2"/><path d="M10.4 16.9A1.6 1.6 0 1 1 13.6 16.9A1.6 1.6 0 1 1 10.4 16.9Z" class="cl-f"/><path d="M3 12A9 9 0 1 1 21 12A9 9 0 1 1 3 12Z" fill="none" stroke="currentColor" stroke-width="2"/>', // circle-help
    pdf: '<path d="M12 7L12 16.5M8.5 13L12 16.5L15.5 13" fill="none" class="cl-s" stroke-width="2"/><path d="M5 8.4C5 6.171 5 4.757 5.879 3.879C6.757 3 8.171 3 10.4 3L13.6 3C15.829 3 17.243 3 18.121 3.879C19 4.757 19 6.171 19 8.4L19 15.6C19 17.829 19 19.243 18.121 20.121C17.243 21 15.829 21 13.6 21L10.4 21C8.171 21 6.757 21 5.879 20.121C5 19.243 5 17.829 5 15.6Z" fill="none" stroke="currentColor" stroke-width="2"/>', // file-down
    castelo: '<defs><mask id="castle-c1-0" maskUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36"><rect x="-6" y="-6" width="36" height="36" fill="#fff"/><path d="M6.7 20C5.585 20 4.879 20 4.439 19.561C4 19.121 4 18.415 4 17.3L4 10.5C4 10.321 4 9.732 4.366 9.366C4.732 9 5.321 9 5.5 9L5.5 9C5.679 9 6.268 9 6.634 9.366C7 9.732 7 10.321 7 10.5L7 11L11 11L11 10C11 9.448 11.448 9 12 9L12 9C12.552 9 13 9.448 13 10L13 11L17 11L17 10.5C17 10.321 17 9.732 17.366 9.366C17.732 9 18.321 9 18.5 9L18.5 9C18.679 9 19.268 9 19.634 9.366C20 9.732 20 10.321 20 10.5L20 17.3C20 18.415 20 19.121 19.561 19.561C19.121 20 18.415 20 17.3 20Z" fill="none" stroke="#000" stroke-width="4.5"/><path d="M6.7 20C5.585 20 4.879 20 4.439 19.561C4 19.121 4 18.415 4 17.3L4 10.5C4 10.321 4 9.732 4.366 9.366C4.732 9 5.321 9 5.5 9L5.5 9C5.679 9 6.268 9 6.634 9.366C7 9.732 7 10.321 7 10.5L7 11L11 11L11 10C11 9.448 11.448 9 12 9L12 9C12.552 9 13 9.448 13 10L13 11L17 11L17 10.5C17 10.321 17 9.732 17.366 9.366C17.732 9 18.321 9 18.5 9L18.5 9C18.679 9 19.268 9 19.634 9.366C20 9.732 20 10.321 20 10.5L20 17.3C20 18.415 20 19.121 19.561 19.561C19.121 20 18.415 20 17.3 20Z" fill="#fff" fill-rule="evenodd"/></mask></defs><g mask="url(#castle-c1-0)"><path d="M9 20V17.5A3 3 0 0 1 15 17.5V20" fill="none" class="cl-s" stroke-width="2"/></g><path d="M6.7 20C5.585 20 4.879 20 4.439 19.561C4 19.121 4 18.415 4 17.3L4 10.5C4 10.321 4 9.732 4.366 9.366C4.732 9 5.321 9 5.5 9L5.5 9C5.679 9 6.268 9 6.634 9.366C7 9.732 7 10.321 7 10.5L7 11L11 11L11 10C11 9.448 11.448 9 12 9L12 9C12.552 9 13 9.448 13 10L13 11L17 11L17 10.5C17 10.321 17 9.732 17.366 9.366C17.732 9 18.321 9 18.5 9L18.5 9C18.679 9 19.268 9 19.634 9.366C20 9.732 20 10.321 20 10.5L20 17.3C20 18.415 20 19.121 19.561 19.561C19.121 20 18.415 20 17.3 20Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 9L12 3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3.929C12 3.677 12 3.396 12.192 3.246C12.385 3.096 12.657 3.164 12.901 3.225L12.901 3.225C14.285 3.571 15.326 3.832 15.391 4.696C15.456 5.56 14.466 5.973 13.149 6.521L13.029 6.571C12.732 6.695 12.445 6.814 12.223 6.666C12 6.518 12 6.207 12 5.885Z" fill="none" stroke="currentColor" stroke-width="2"/>', // castle
    pessoas: '<defs><mask id="users-m0" maskUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36"><rect x="-6" y="-6" width="36" height="36" fill="#fff"/><path d="M5.25 8.25A3.25 3.25 0 1 1 11.75 8.25A3.25 3.25 0 1 1 5.25 8.25Z" fill="#000" stroke="#000" stroke-width="5.5" stroke-linejoin="round"/><path d="M3 18.2C3 16.433 4.433 15 6.2 15L10.8 15C12.567 15 14 16.433 14 18.2L14 18.2C14 18.642 13.642 19 13.2 19L3.8 19C3.358 19 3 18.642 3 18.2Z" fill="#000" stroke="#000" stroke-width="5.5" stroke-linejoin="round"/></mask><mask id="users-m1" maskUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36"><rect x="-6" y="-6" width="36" height="36" fill="#fff"/><path d="M5.25 8.25A3.25 3.25 0 1 1 11.75 8.25A3.25 3.25 0 1 1 5.25 8.25Z" fill="#000" stroke="#000" stroke-width="5.5" stroke-linejoin="round"/><path d="M3 18.2C3 16.433 4.433 15 6.2 15L10.8 15C12.567 15 14 16.433 14 18.2L14 18.2C14 18.642 13.642 19 13.2 19L3.8 19C3.358 19 3 18.642 3 18.2Z" fill="#000" stroke="#000" stroke-width="5.5" stroke-linejoin="round"/></mask><mask id="users-c1-0" maskUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36"><rect x="-6" y="-6" width="36" height="36" fill="#fff"/><path d="M3 18.2C3 16.433 4.433 15 6.2 15L10.8 15C12.567 15 14 16.433 14 18.2L14 18.2C14 18.642 13.642 19 13.2 19L3.8 19C3.358 19 3 18.642 3 18.2Z" fill="none" stroke="#000" stroke-width="4.5"/><path d="M-12 -12H36V36H-12ZM3 18.2C3 16.433 4.433 15 6.2 15L10.8 15C12.567 15 14 16.433 14 18.2L14 18.2C14 18.642 13.642 19 13.2 19L3.8 19C3.358 19 3 18.642 3 18.2Z" fill="#fff" fill-rule="evenodd"/></mask><mask id="users-m2" maskUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36"><rect x="-6" y="-6" width="36" height="36" fill="#fff"/><path d="M3 18.2C3 16.433 4.433 15 6.2 15L10.8 15C12.567 15 14 16.433 14 18.2L14 18.2C14 18.642 13.642 19 13.2 19L3.8 19C3.358 19 3 18.642 3 18.2Z" fill="#000" stroke="#000" stroke-width="5.5" stroke-linejoin="round"/></mask></defs><g mask="url(#users-m0)"><path d="M14.15 7.6A2.6 2.6 0 1 1 19.35 7.6A2.6 2.6 0 1 1 14.15 7.6Z" fill="none" class="cl-s" stroke-width="2"/></g><g mask="url(#users-c1-0)"><g mask="url(#users-m1)"><path d="M14 18C14 16.343 15.343 15 17 15L18 15C19.657 15 21 16.343 21 18L21 18C21 18.552 20.552 19 20 19L15 19C14.448 19 14 18.552 14 18Z" fill="none" class="cl-s" stroke-width="2"/></g></g><g mask="url(#users-m2)"><path d="M5.25 8.25A3.25 3.25 0 1 1 11.75 8.25A3.25 3.25 0 1 1 5.25 8.25Z" fill="none" stroke="currentColor" stroke-width="2"/></g><path d="M3 18.2C3 16.433 4.433 15 6.2 15L10.8 15C12.567 15 14 16.433 14 18.2L14 18.2C14 18.642 13.642 19 13.2 19L3.8 19C3.358 19 3 18.642 3 18.2Z" fill="none" stroke="currentColor" stroke-width="2"/>', // users
    escudo: '<path d="M5 6A3 3 0 0 1 8 3H16A3 3 0 0 1 19 6V11.5A9.946 9.946 0 0 1 12 21A9.946 9.946 0 0 1 5 11.5Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3L12 21" fill="none" stroke="currentColor" stroke-width="2"/>', // shield-half
    mapa: '<defs><mask id="map-c1-0" maskUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36"><rect x="-6" y="-6" width="36" height="36" fill="#fff"/><path d="M3 9.27C3 8.333 3 7.696 3.33 7.238C3.661 6.78 4.265 6.578 5.154 6.282L8.772 5.076C8.866 5.045 8.935 5.022 9 5.022C9.065 5.022 9.134 5.045 9.228 5.076L14.772 6.924C14.866 6.955 14.935 6.978 15 6.978C15.065 6.978 15.134 6.955 15.228 6.924L16.854 6.382C18.565 5.812 19.546 5.485 20.273 6.008C21 6.532 21 7.566 21 9.37L21 14.73C21 15.667 21 16.304 20.67 16.762C20.339 17.22 19.735 17.422 18.846 17.718L15.228 18.924C15.134 18.955 15.065 18.978 15 18.978C14.935 18.978 14.866 18.955 14.772 18.924L9.228 17.076C9.134 17.045 9.065 17.022 9 17.022C8.935 17.022 8.866 17.045 8.772 17.076L7.146 17.618C5.435 18.188 4.454 18.515 3.727 17.992C3 17.468 3 16.434 3 14.63Z" fill="none" stroke="#000" stroke-width="4.5"/><path d="M3 9.27C3 8.333 3 7.696 3.33 7.238C3.661 6.78 4.265 6.578 5.154 6.282L8.772 5.076C8.866 5.045 8.935 5.022 9 5.022C9.065 5.022 9.134 5.045 9.228 5.076L14.772 6.924C14.866 6.955 14.935 6.978 15 6.978C15.065 6.978 15.134 6.955 15.228 6.924L16.854 6.382C18.565 5.812 19.546 5.485 20.273 6.008C21 6.532 21 7.566 21 9.37L21 14.73C21 15.667 21 16.304 20.67 16.762C20.339 17.22 19.735 17.422 18.846 17.718L15.228 18.924C15.134 18.955 15.065 18.978 15 18.978C14.935 18.978 14.866 18.955 14.772 18.924L9.228 17.076C9.134 17.045 9.065 17.022 9 17.022C8.935 17.022 8.866 17.045 8.772 17.076L7.146 17.618C5.435 18.188 4.454 18.515 3.727 17.992C3 17.468 3 16.434 3 14.63Z" fill="#fff" fill-rule="evenodd"/></mask><mask id="map-c2-0" maskUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36"><rect x="-6" y="-6" width="36" height="36" fill="#fff"/><path d="M3 9.27C3 8.333 3 7.696 3.33 7.238C3.661 6.78 4.265 6.578 5.154 6.282L8.772 5.076C8.866 5.045 8.935 5.022 9 5.022C9.065 5.022 9.134 5.045 9.228 5.076L14.772 6.924C14.866 6.955 14.935 6.978 15 6.978C15.065 6.978 15.134 6.955 15.228 6.924L16.854 6.382C18.565 5.812 19.546 5.485 20.273 6.008C21 6.532 21 7.566 21 9.37L21 14.73C21 15.667 21 16.304 20.67 16.762C20.339 17.22 19.735 17.422 18.846 17.718L15.228 18.924C15.134 18.955 15.065 18.978 15 18.978C14.935 18.978 14.866 18.955 14.772 18.924L9.228 17.076C9.134 17.045 9.065 17.022 9 17.022C8.935 17.022 8.866 17.045 8.772 17.076L7.146 17.618C5.435 18.188 4.454 18.515 3.727 17.992C3 17.468 3 16.434 3 14.63Z" fill="none" stroke="#000" stroke-width="4.5"/><path d="M3 9.27C3 8.333 3 7.696 3.33 7.238C3.661 6.78 4.265 6.578 5.154 6.282L8.772 5.076C8.866 5.045 8.935 5.022 9 5.022C9.065 5.022 9.134 5.045 9.228 5.076L14.772 6.924C14.866 6.955 14.935 6.978 15 6.978C15.065 6.978 15.134 6.955 15.228 6.924L16.854 6.382C18.565 5.812 19.546 5.485 20.273 6.008C21 6.532 21 7.566 21 9.37L21 14.73C21 15.667 21 16.304 20.67 16.762C20.339 17.22 19.735 17.422 18.846 17.718L15.228 18.924C15.134 18.955 15.065 18.978 15 18.978C14.935 18.978 14.866 18.955 14.772 18.924L9.228 17.076C9.134 17.045 9.065 17.022 9 17.022C8.935 17.022 8.866 17.045 8.772 17.076L7.146 17.618C5.435 18.188 4.454 18.515 3.727 17.992C3 17.468 3 16.434 3 14.63Z" fill="#fff" fill-rule="evenodd"/></mask></defs><g mask="url(#map-c1-0)"><path d="M9 5L9 17" fill="none" class="cl-s" stroke-width="2"/></g><g mask="url(#map-c2-0)"><path d="M15 7L15 19" fill="none" class="cl-s" stroke-width="2"/></g><path d="M3 9.27C3 8.333 3 7.696 3.33 7.238C3.661 6.78 4.265 6.578 5.154 6.282L8.772 5.076C8.866 5.045 8.935 5.022 9 5.022C9.065 5.022 9.134 5.045 9.228 5.076L14.772 6.924C14.866 6.955 14.935 6.978 15 6.978C15.065 6.978 15.134 6.955 15.228 6.924L16.854 6.382C18.565 5.812 19.546 5.485 20.273 6.008C21 6.532 21 7.566 21 9.37L21 14.73C21 15.667 21 16.304 20.67 16.762C20.339 17.22 19.735 17.422 18.846 17.718L15.228 18.924C15.134 18.955 15.065 18.978 15 18.978C14.935 18.978 14.866 18.955 14.772 18.924L9.228 17.076C9.134 17.045 9.065 17.022 9 17.022C8.935 17.022 8.866 17.045 8.772 17.076L7.146 17.618C5.435 18.188 4.454 18.515 3.727 17.992C3 17.468 3 16.434 3 14.63Z" fill="none" stroke="currentColor" stroke-width="2"/>', // map
    alvo: '<path d="M7 12A5 5 0 1 1 17 12A5 5 0 1 1 7 12Z" fill="none" class="cl-s" stroke-width="2"/><path d="M10 12A2 2 0 1 1 14 12A2 2 0 1 1 10 12Z" class="cl-f"/><path d="M3 12A9 9 0 1 1 21 12A9 9 0 1 1 3 12Z" fill="none" stroke="currentColor" stroke-width="2"/>', // target
    raio: '<path d="M13.25 6.905C13.452 4.405 13.528 3.469 12.832 3.2C12.135 2.931 11.562 3.675 10.031 5.66L5.836 11.101C4.913 12.298 4.462 12.882 4.736 13.441C5.011 14 5.75 14 7.261 14L11 14L10.75 17.095C10.548 19.595 10.472 20.531 11.168 20.8C11.865 21.069 12.438 20.325 13.969 18.34L18.164 12.899C19.087 11.702 19.538 11.118 19.264 10.559C18.989 10 18.25 10 16.739 10L13 10Z" fill="none" stroke="currentColor" stroke-width="2"/>', // zap
    mochila: '<defs><mask id="backpack-c3-0" maskUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36"><rect x="-6" y="-6" width="36" height="36" fill="#fff"/><path d="M5 14C5 11.228 5 9.343 6.172 8.172C7.343 7 9.228 7 12 7L12 7C14.772 7 16.657 7 17.828 8.172C19 9.343 19 11.228 19 14L19 16.5C19 18.357 19 19.536 18.268 20.268C17.536 21 16.357 21 14.5 21L9.5 21C7.643 21 6.464 21 5.732 20.268C5 19.536 5 18.357 5 16.5Z" fill="none" stroke="#000" stroke-width="4.5"/><path d="M5 14C5 11.228 5 9.343 6.172 8.172C7.343 7 9.228 7 12 7L12 7C14.772 7 16.657 7 17.828 8.172C19 9.343 19 11.228 19 14L19 16.5C19 18.357 19 19.536 18.268 20.268C17.536 21 16.357 21 14.5 21L9.5 21C7.643 21 6.464 21 5.732 20.268C5 19.536 5 18.357 5 16.5Z" fill="#fff" fill-rule="evenodd"/></mask></defs><path d="M9 12L15 12" fill="none" class="cl-s" stroke-width="2"/><g mask="url(#backpack-c3-0)"><path d="M9 21V18A2 2 0 0 1 11 16H13A2 2 0 0 1 15 18V21" fill="none" class="cl-s" stroke-width="2"/></g><path d="M9 7V5A2 2 0 0 1 11 3H13A2 2 0 0 1 15 5V7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 14C5 11.228 5 9.343 6.172 8.172C7.343 7 9.228 7 12 7L12 7C14.772 7 16.657 7 17.828 8.172C19 9.343 19 11.228 19 14L19 16.5C19 18.357 19 19.536 18.268 20.268C17.536 21 16.357 21 14.5 21L9.5 21C7.643 21 6.464 21 5.732 20.268C5 19.536 5 18.357 5 16.5Z" fill="none" stroke="currentColor" stroke-width="2"/>', // backpack
    varinha: '<path d="M4.92 6.6A1.28 1.28 0 1 1 7.48 6.6A1.28 1.28 0 1 1 4.92 6.6Z" class="cl-f"/><path d="M18.32 18A1.28 1.28 0 1 1 20.88 18A1.28 1.28 0 1 1 18.32 18Z" class="cl-f"/><path d="M3.3 20.7L11.6 12.4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.227 5.738C15.794 3.947 16.014 3.251 16.6 3.251C17.186 3.251 17.406 3.947 17.973 5.738L18.042 5.958L18.262 6.027C20.053 6.594 20.749 6.814 20.749 7.4C20.749 7.986 20.053 8.206 18.262 8.773L18.042 8.842L17.973 9.062C17.406 10.853 17.186 11.549 16.6 11.549C16.014 11.549 15.794 10.853 15.227 9.062L15.158 8.842L14.938 8.773C13.147 8.206 12.451 7.986 12.451 7.4C12.451 6.814 13.147 6.594 14.938 6.027L15.158 5.958Z" fill="none" stroke="currentColor" stroke-width="2"/>', // wand
    machado: '<path d="M5.849 21.651L19.001 8.499" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14.306 13.138C14.726 13.558 14.992 13.825 15.324 13.825C15.655 13.825 15.922 13.558 16.342 13.138L17.134 12.346C17.554 11.926 17.821 11.659 17.821 11.328C17.821 10.996 17.554 10.73 17.134 10.309L15.324 8.499L14.669 6.628C14.122 5.065 13.824 4.215 13.07 4.043C12.316 3.871 11.679 4.508 10.508 5.678L9.674 6.512C8.504 7.683 7.867 8.32 8.039 9.074C8.211 9.828 9.061 10.126 10.624 10.673L12.495 11.328Z" fill="none" stroke="currentColor" stroke-width="2"/>', // axe
    pena: '<defs><mask id="feather-c2-0" maskUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36"><rect x="-6" y="-6" width="36" height="36" fill="#fff"/><path d="M8.16 19C7.268 19 6.703 19 6.351 18.649C6 18.297 6 17.732 6 16.84L6 12.044C6 11.613 6 11.301 6.107 11.044C6.213 10.787 6.433 10.567 6.738 10.262L13.564 3.436C13.567 3.433 13.787 3.213 14.044 3.107C14.301 3 14.613 3 14.617 3L14.617 3C14.658 3 17.485 3 19.243 4.757C21 6.515 21 9.342 21 9.383L21 10.355C21 10.444 21 10.728 20.911 10.966C20.821 11.204 20.634 11.418 20.575 11.485L14.753 18.139C14.442 18.495 14.219 18.75 13.943 18.875C13.668 19 13.329 19 12.857 19Z" fill="none" stroke="#000" stroke-width="4.5"/><path d="M8.16 19C7.268 19 6.703 19 6.351 18.649C6 18.297 6 17.732 6 16.84L6 12.044C6 11.613 6 11.301 6.107 11.044C6.213 10.787 6.433 10.567 6.738 10.262L13.564 3.436C13.567 3.433 13.787 3.213 14.044 3.107C14.301 3 14.613 3 14.617 3L14.617 3C14.658 3 17.485 3 19.243 4.757C21 6.515 21 9.342 21 9.383L21 10.355C21 10.444 21 10.728 20.911 10.966C20.821 11.204 20.634 11.418 20.575 11.485L14.753 18.139C14.442 18.495 14.219 18.75 13.943 18.875C13.668 19 13.329 19 12.857 19Z" fill="#fff" fill-rule="evenodd"/></mask></defs><g mask="url(#feather-c2-0)"><path d="M5.7 16.3L16 8" fill="none" class="cl-s" stroke-width="2"/></g><path d="M11.4 11.7L13.9 14.8" fill="none" class="cl-s" stroke-width="2"/><path d="M8.16 19C7.268 19 6.703 19 6.351 18.649C6 18.297 6 17.732 6 16.84L6 12.044C6 11.613 6 11.301 6.107 11.044C6.213 10.787 6.433 10.567 6.738 10.262L13.564 3.436C13.567 3.433 13.787 3.213 14.044 3.107C14.301 3 14.613 3 14.617 3L14.617 3C14.658 3 17.485 3 19.243 4.757C21 6.515 21 9.342 21 9.383L21 10.355C21 10.444 21 10.728 20.911 10.966C20.821 11.204 20.634 11.418 20.575 11.485L14.753 18.139C14.442 18.495 14.219 18.75 13.943 18.875C13.668 19 13.329 19 12.857 19Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.7 21.3L5.7 16.3" fill="none" stroke="currentColor" stroke-width="2"/>', // feather
    pergaminho: '<path d="M9.5 12L14.5 12" fill="none" class="cl-s" stroke-width="2"/><path d="M6 8L6 16M18 8L18 16" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 6C4 4.895 4.895 4 6 4L18 4C19.105 4 20 4.895 20 6L20 6C20 7.105 19.105 8 18 8L6 8C4.895 8 4 7.105 4 6Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 18C4 16.895 4.895 16 6 16L18 16C19.105 16 20 16.895 20 18L20 18C20 19.105 19.105 20 18 20L6 20C4.895 20 4 19.105 4 18Z" fill="none" stroke="currentColor" stroke-width="2"/>', // scroll
    lua: '<path d="M11.56 2.272A9.05 9.05 0 1 0 21.678 12.39A8 8 0 0 1 11.56 2.272Z" fill="none" stroke="currentColor" stroke-width="2"/>', // moon
    sol: '<path d="M20.3 12L21 12M17.869 17.869L18.364 18.364M12 20.3L12 21M6.131 17.869L5.636 18.364M3.7 12L3 12M6.131 6.131L5.636 5.636M12 3.7L12 3M17.869 6.131L18.364 5.636" fill="none" class="cl-s" stroke-width="2"/><path d="M8.25 12A3.75 3.75 0 1 1 15.75 12A3.75 3.75 0 1 1 8.25 12Z" fill="none" stroke="currentColor" stroke-width="2"/>', // sun
  };
  const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
  // um ícone por passo, na navegação e no título do passo
  const ICONE_PASSO = { inicio: 'castelo', atributos: 'dado', raca: 'pessoas', classe: 'escudo', origem: 'mapa', pericias: 'alvo', poderes: 'raio', equipamento: 'mochila', magias: 'varinha', ataques: 'machado', toques: 'pena', resumo: 'pergaminho' };

  // Texto das regras (Markdown simples dos livros) em HTML.
  const inline = (s) => esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\[mágico\]/gi, '<span class="magico">mágico</span>');
  function md(texto) {
    if (!texto) return '';
    return String(texto).replace(/\r/g, '').split(/\n{2,}/).map((bloco) => {
      const linhas = bloco.split('\n').filter((l) => l.trim() && !/^\s*(-{3,}|\*{3,})\s*$/.test(l));
      if (!linhas.length) return '';
      if (linhas.every((l) => /^\s*\|/.test(l))) {
        const rows = linhas.filter((l) => !/^\s*\|[\s:|-]+\|\s*$/.test(l)).map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
        return '<table>' + rows.map((r, i) => '<tr>' + r.map((c) => (i ? `<td>${inline(c)}</td>` : `<th>${inline(c)}</th>`)).join('') + '</tr>').join('') + '</table>';
      }
      let html = '';
      let par = [];
      let lista = [];
      const fecharPar = () => { if (par.length) { html += `<p>${inline(par.join(' '))}</p>`; par = []; } };
      const fecharLista = () => { if (lista.length) { html += '<ul>' + lista.map((x) => `<li>${inline(x)}</li>`).join('') + '</ul>'; lista = []; } };
      linhas.forEach((l) => {
        if (/^\s*[-•] /.test(l)) { fecharPar(); lista.push(l.replace(/^\s*[-•] /, '')); } else { fecharLista(); par.push(l.replace(/^>\s?/, '')); }
      });
      fecharPar(); fecharLista();
      return html;
    }).join('');
  }

  // ---------- estado ----------
  function normalizar(s) {
    const n = R.estadoNovo();
    return {
      ...n, ...s,
      fontes: { ...n.fontes, ...(s.fontes || {}) },
      atributos: { ...n.atributos, ...(s.atributos || {}), base: { ...n.atributos.base, ...((s.atributos || {}).base || {}) } },
      equipamento: { ...n.equipamento, ...(s.equipamento || {}) },
      descricao: { ...n.descricao, ...(s.descricao || {}) },
      escolhas: s.escolhas || {},
      magias: s.magias || [],
      ataquesManuais: Array.isArray(s.ataquesManuais) ? s.ataquesManuais : [],
      ataquesNaFicha: Array.isArray(s.ataquesNaFicha) ? s.ataquesNaFicha : null,
    };
  }
  function carregar() {
    try {
      const s = JSON.parse(localStorage.getItem(CHAVE));
      if (s && s.versao === 1) return normalizar(s);
    } catch (e) { /* estado salvo inválido: começa do zero */ }
    return R.estadoNovo();
  }
  let estado = carregar();
  let passoAtual = (() => { try { return localStorage.getItem(CHAVE + ':passo') || 'inicio'; } catch (e) { return 'inicio'; } })();
  let ficha = R.calcular(estado);
  // aberto: vaga de poder com a lista aberta (null = a primeira vazia; '' = nenhuma)
  const ui = { buscaOrigem: '', buscaPoder: {}, grupoPoder: {}, fontePoder: {}, aberto: null, circulo: 0, magiaClasse: null, rolarPara: null, loja: { busca: '', cat: 'armas' }, poss: { busca: '', cat: 'magicos' }, anexo: true, entrar: false, gerando: false };

  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(estado)); localStorage.setItem(CHAVE + ':passo', passoAtual); } catch (e) { /* armazenamento indisponível */ }
  }
  function limparEscolhas(prefixos) {
    Object.keys(estado.escolhas).forEach((k) => { if (prefixos.some((p) => k.startsWith(p))) delete estado.escolhas[k]; });
  }

  // ---------- passos ----------
  const PASSOS = [
    { id: 'inicio', nome: 'Início' },
    { id: 'atributos', nome: 'Atributos' },
    { id: 'raca', nome: 'Raça' },
    { id: 'classe', nome: 'Classe' },
    { id: 'origem', nome: 'Origem' },
    { id: 'pericias', nome: 'Perícias' },
    { id: 'poderes', nome: 'Poderes' },
    { id: 'equipamento', nome: 'Equipamento' },
    { id: 'magias', nome: 'Magias' },
    { id: 'ataques', nome: 'Ataques' },
    { id: 'toques', nome: 'Toques finais' },
    { id: 'resumo', nome: 'Ficha e PDF' },
  ];
  const nomePasso = (id) => (PASSOS.find((p) => p.id === id) || {}).nome || id;

  function pendencias() {
    const lista = ficha.pendencias.slice();
    if (!estado.descricao.personagem.trim()) lista.push({ passo: 'toques', texto: 'Dê um nome ao personagem' });
    return lista;
  }
  const REGRA_AVISO = {
    atributos: /pontos de atributo/,
    pericias: /escolhida duas vezes|perícias de classe|por Inteligência|Você marcou/,
    poderes: /pré-requisito|O poder .* foi escolhido|Aumento de Atributo/,
    equipamento: /armadura|escudo|Sobrecarregado|Carga|compras|Gigantes|norma de São Arnaldo|Devoto da Natureza/,
    magias: /magia|Elemental|círculo/i,
  };
  const avisosDo = (passo) => (REGRA_AVISO[passo] ? ficha.avisos.filter((a) => REGRA_AVISO[passo].test(a) && !/Tabela 1-3/.test(a)) : []);
  function passoCompleto(id) {
    switch (id) {
      case 'inicio': return true;
      case 'raca': return !!estado.raca;
      case 'classe': return !!estado.classe;
      case 'origem': return !!estado.origem;
      case 'pericias': case 'equipamento': case 'magias': case 'ataques': return !!estado.classe;
      case 'poderes': return !!(estado.raca && estado.classe && estado.origem);
      case 'atributos': return true;
      case 'toques': return !!estado.descricao.personagem.trim();
      default: return false;
    }
  }

  // ---------- pedaços de interface ----------
  function moldura(id, titulo, intro, conteudo) {
    const i = PASSOS.findIndex((p) => p.id === id);
    const ant = PASSOS[i - 1];
    const prox = PASSOS[i + 1];
    const pend = pendencias().filter((p) => p.passo === id);
    const avs = avisosDo(id);
    return `<header class="passo-cab"><span class="selo-passo">${ic(ICONE_PASSO[id] || 'castelo')}</span><div><h1>${titulo}</h1>${intro ? `<p>${intro}</p>` : ''}</div></header>
      ${avs.length ? `<div class="nota alerta" role="alert">${ic('alerta')}<div><ul>${avs.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div></div>` : ''}
      ${conteudo}
      ${pend.length ? `<div class="nota pendente">${ic('info')}<div><strong>Ainda falta neste passo:</strong><ul>${pend.map((p) => `<li>${esc(p.texto)}</li>`).join('')}</ul></div></div>` : ''}
      <footer class="passo-pe">
        ${ant ? `<button class="btn" data-acao="ir" data-passo="${ant.id}">${ic('esquerda')}${ant.nome}</button>` : '<span></span>'}
        ${prox ? `<button class="btn primario" data-acao="ir" data-passo="${prox.id}">${prox.nome}${ic('direita')}</button>` : ''}
      </footer>`;
  }
  const vazio = (titulo, texto, extra = '') => `<div class="vazio-estado"><strong>${titulo}</strong>${texto}${extra ? `<div style="margin-top:12px">${extra}</div>` : ''}</div>`;
  const irBtn = (passo, rotulo) => `<button class="btn peq" data-acao="ir" data-passo="${passo}">${rotulo || 'Ir para ' + nomePasso(passo)}${ic('direita')}</button>`;
  const contador = (n, max) => `<span class="contador ${n >= max ? 'ok' : 'falta'}">${n} de ${max}</span>`;
  const fonteTag = (fonte) => (fonte === 'DB' ? '<span class="fonte-tag db" title="Dragão Brasil Especial Ghanor">DB</span>' : '');
  const pag = (livro, p) => (p ? `<span class="pag">${livro || 'LB'} p. ${esc(p)}</span>` : '');

  function descreverEfeito(e) {
    switch (e.t) {
      case 'treino': return 'treinado em ' + nomePer(e.p);
      case 'pericia': return `${sinal(e.v)} em ${nomePer(e.p)}`;
      case 'pv1': return `+${e.v} PV`;
      case 'pvNivel': return `+${e.v} PV por nível`;
      case 'pm': return `+${e.v} PM`;
      case 'pmNivel': return `+${e.v} PM por nível`;
      case 'pmAtr': return `PM + ${R.NOME_ATR[e.a]}`;
      case 'rd': return `redução de dano ${e.v}`;
      case 'danoTodos': return `+${e.v} em rolagens de dano`;
      case 'defesa': return `+${e.v} na Defesa`;
      case 'resist': return `+${e.v} em testes de resistência`;
      case 'danoCorpo': return `+${e.v} em dano corpo a corpo`;
      case 'desloc': return `${e.v >= 0 ? '+' : ''}${dec(e.v)}m de deslocamento`;
      case 'carga': return `+${e.v} espaços de carga`;
      case 'cargaAtr': return `carga + ${R.NOME_ATR[e.a]}`;
      case 'meioEspacoQuarto': return 'itens de ½ espaço ocupam ¼';
      case 'atr': return `${R.ABREV[e.a]} ${sinal(e.v)}`;
      case 'proficiencia': return 'proficiência com ' + (R.PROFICIENCIAS[e.v] || (D.catalogo[e.v] || {}).nome || e.v).toLowerCase();
      case 'magia': return 'aprende ' + ((D.magias[e.id] || {}).nome || e.id);
      default: return null;
    }
  }

  // controle de escolha numa lista (atributos, perícias, mutações)
  function chipsLista({ chave, opcoes, max, valor, bloqueio, sub }) {
    return `<div class="chips">${opcoes.map((o) => {
      const on = valor.includes(o.v);
      const motivo = !on && bloqueio ? bloqueio(o.v) : null;
      const cheio = !on && max > 1 && valor.length >= max;
      return `<button class="chip" data-acao="lista" data-chave="${chave}" data-v="${esc(o.v)}" data-max="${max}" ${sub ? `data-sub="${sub}"` : ''} aria-pressed="${on}" ${motivo || cheio ? 'disabled' : ''} data-foco="${chave}|${esc(o.v)}" ${motivo ? `title="${esc(motivo)}"` : ''}>${on ? ic('check') : ''}${esc(o.n)}${motivo ? ` <small>(${esc(motivo)})</small>` : ''}</button>`;
    }).join('')}</div>`;
  }
  const opcoesAtr = R.ATRS.map((a) => ({ v: a, n: R.NOME_ATR[a] }));
  const opcoesPericias = () => D.pericias.map((p) => ({ v: p.id, n: p.nome }));

  function magiasDe(tipoMagia) {
    return Object.values(D.magias).filter((m) => (m.circulo || 1) === 1 && (comDB() || m.fonte !== 'DB') && (tipoMagia === 'qualquer' || new RegExp(tipoMagia).test(m.tipo || ''))).sort(porNome);
  }
  function resumoMagia(m) {
    return [m.escola, m.execucao && 'execução ' + m.execucao, m.alcance && 'alcance ' + m.alcance, m.duracao && 'duração ' + m.duracao].filter(Boolean).join(' · ');
  }
  function textoMagia(m) {
    const ap = (m.aprimoramentos || []).map((a) => `<li>${a.custo ? `<strong>${esc(a.custo)}:</strong> ` : ''}${inline(a.texto)}</li>`).join('');
    const stats = [['Alvo', m.alvo], ['Área', m.area], ['Efeito', m.efeito], ['Resistência', m.resistencia]].filter(([, v]) => v).map(([k, v]) => `<strong>${k}:</strong> ${esc(v)}`).join('; ');
    return `${stats ? `<p>${stats}.</p>` : ''}${md(m.descricao) || '<p><em>O livro não traz a descrição desta magia.</em></p>'}${ap ? `<ul>${ap}</ul>` : ''}<p class="pag">${m.fonte} p. ${esc(m.pagina)}</p>`;
  }

  // Escolhas genéricas de raça, classe e origem.
  function controleEscolha(e, fonte) {
    const v = estado.escolhas[e.chave];
    switch (e.tipo) {
      case 'atributos': {
        const val = v || [];
        return `<h3>${esc(e.rotulo || 'Atributos')} ${contador(val.length, e.quantidade)}</h3>${chipsLista({ chave: e.chave, opcoes: opcoesAtr, max: e.quantidade, valor: val, bloqueio: (a) => ((e.excluir || []).includes(a) ? e.motivoExcluir || 'não pode' : null) })}`;
      }
      case 'pericias': {
        const val = v || [];
        return `<h3>${esc(e.rotulo || 'Perícias')} ${contador(val.length, e.quantidade)}</h3>${chipsLista({ chave: e.chave, opcoes: opcoesPericias().filter((o) => o.v !== 'oficio'), max: e.quantidade, valor: val, bloqueio: (p) => treinadaFora(p, (x) => x.fonte.chave === fonte.chave) })}`;
      }
      case 'proficiencias': {
        // Amnésico: o livro não dá proficiências (LB p. 64); o mestre pode decidir que o treinamento esquecido as inclui
        const val = v || [];
        const daClasse = new Set(ficha.classe ? ficha.classe.proficiencias : []);
        const deOutraFonte = (p) => ficha.efeitos.find((x) => x.t === 'proficiencia' && x.v === p && x.fonte.chave !== fonte.chave);
        const motivoGrupo = (p) => (daClasse.has(p) ? 'já é da classe' : deOutraFonte(p) ? 'já vem de ' + deOutraFonte(p).fonte.nome : null);
        const NOME_GRUPO = { marcial: 'armas marciais', exotica: 'armas exóticas' };
        const motivoArma = (id) => {
          const a = D.catalogo[id] || {};
          if (daClasse.has(a.proficiencia) || deOutraFonte(a.proficiencia) || val.includes(a.proficiencia)) return 'já coberta por ' + NOME_GRUPO[a.proficiencia];
          return motivoGrupo(id);
        };
        const grupos = Object.entries(R.PROFICIENCIAS).map(([id, n]) => ({ v: id, n }));
        const armasDe = (p) => D.armas.filter((a) => a.proficiencia === p).slice().sort(porNome).map((a) => ({ v: a.id, n: a.nome }));
        return `<h3>${esc(e.rotulo)}</h3>
          <p class="dica">O livro não dá proficiências ao Amnésico (LB p. 64). Marque aqui só o que o mestre decidir que o seu treinamento esquecido inclui, como armaduras pesadas ou um martelo: o app aplica na ficha (armadura sem penalidade nas perícias, ataque sem –5, brunea no equipamento inicial).</p>
          <div class="campo"><span>Grupos</span>${chipsLista({ chave: e.chave, opcoes: grupos, max: 99, valor: val, bloqueio: motivoGrupo })}</div>
          <div class="campo"><span>Armas marciais, uma a uma</span>${chipsLista({ chave: e.chave, opcoes: armasDe('marcial'), max: 99, valor: val, bloqueio: motivoArma })}</div>
          <div class="campo"><span>Armas exóticas, uma a uma</span>${chipsLista({ chave: e.chave, opcoes: armasDe('exotica'), max: 99, valor: val, bloqueio: motivoArma })}</div>`;
      }
      case 'oficio':
        return `<h3>${esc(e.rotulo || 'Ofício')}</h3><label class="campo" style="max-width:320px"><span>Especialidade</span><input type="text" list="lista-oficios" value="${esc(v || '')}" placeholder="armeiro, alquimista, escriba…" data-mudar="escolha-texto" data-chave="${e.chave}" data-foco="${e.chave}"></label>`;
      case 'opcao':
        return `<h3>${esc(e.rotulo)}</h3><div class="chips">${e.opcoes.map((o) => `<button class="chip" data-acao="escolha" data-chave="${e.chave}" data-v="${esc(o)}" aria-pressed="${v === o}" data-foco="${e.chave}|${esc(o)}">${v === o ? ic('check') : ''}${esc(o[0].toUpperCase() + o.slice(1))}</button>`).join('')}</div>`;
      case 'magia': {
        const val = v || {};
        const lista = magiasDe(e.tipoMagia || 'qualquer').filter((x) => !(e.excluirMagias || []).includes(x.id));
        const m = D.magias[val.id];
        const atrs = e.atributos || ['car'];
        return `<h3>${esc(e.rotulo)}</h3>
          <label class="campo" style="max-width:420px"><span>Magia</span><select data-mudar="escolha-magia" data-chave="${e.chave}" data-atr="${val.atr || atrs[0]}" data-foco="${e.chave}"><option value="">Escolha…</option>${lista.map((x) => `<option value="${x.id}" ${x.id === val.id ? 'selected' : ''}>${esc(x.nome)}${x.fonte === 'DB' ? ' (DB)' : ''}</option>`).join('')}</select></label>
          ${atrs.length > 1 ? `<div class="campo"><span>Atributo para lançar</span><div class="chips">${atrs.map((a) => `<button class="chip" data-acao="escolha-magia-atr" data-chave="${e.chave}" data-v="${a}" aria-pressed="${(val.atr || atrs[0]) === a}" data-foco="${e.chave}|${a}">${R.NOME_ATR[a]}</button>`).join('')}</div></div>` : ''}
          ${m ? `<div class="regra"><p class="pag">${esc(resumoMagia(m))}</p>${textoMagia(m)}</div>` : ''}`;
      }
      case 'versatil': return `<div class="nota info">${ic('info')}<div>As perícias de <strong>Versátil</strong> ficam no passo Perícias. ${irBtn('pericias')}</div></div>`;
      case 'poder': return `<div class="nota info">${ic('info')}<div><strong>${esc(e.rotulo || 'Poder')}:</strong> você escolhe no passo Poderes. ${irBtn('poderes')}</div></div>`;
      case 'origemExtra': return `<div class="nota info">${ic('info')}<div>A segunda origem de <strong>Longa Infância</strong> fica no passo Origem. ${irBtn('origem')}</div></div>`;
      case 'especialista': return `<div class="nota info">${ic('info')}<div>As perícias de <strong>Especialista</strong> ficam no passo Perícias. ${irBtn('pericias')}</div></div>`;
      case 'itemLivre': return `<div class="nota info">${ic('info')}<div><strong>${esc(e.rotulo)}</strong>: você escolhe no passo Equipamento. ${irBtn('equipamento')}</div></div>`;
      default: return '';
    }
  }

  /** Motivo de bloqueio se a perícia já está treinada por outra fonte. */
  function treinadaFora(p, ehDoGrupo) {
    const outras = ficha.efeitos.filter((x) => x.t === 'treino' && x.p === p && !ehDoGrupo(x));
    if (!outras.length) return null;
    const f = outras[0].fonte;
    if (f.chave === 'classe.pericias') return 'já é de classe';
    if (f.chave === 'int.pericias') return 'já escolhida por Int';
    return 'já vem de ' + f.nome.replace(' (Longa Infância)', '');
  }

  // ---------- nível ----------
  const PATAMARES = [['Iniciante', 1, 4], ['Veterano', 5, 10], ['Campeão', 11, 16], ['Lenda', 17, 20]];
  function seletorNivel() {
    const n = ficha.nivel;
    return `<div class="niveis" role="group" aria-label="Nível do personagem">${PATAMARES.map(([nome, de, ate]) => `<div class="patamar ${n >= de && n <= ate ? 'atual' : ''}"><span class="patamar-nome">${nome} <small>${de}º–${ate}º</small></span><div class="patamar-niveis" style="--n:${ate - de + 1}">${Array.from({ length: ate - de + 1 }, (_, i) => de + i).map((k) => `<button data-acao="nivel" data-v="${k}" aria-pressed="${k === n}" aria-label="${k}º nível" data-foco="nv-${k}">${k}</button>`).join('')}</div></div>`).join('')}</div>`;
  }
  function textoNivel() {
    const n = ficha.nivel;
    if (n === 1) return 'Um aventureiro iniciante começa no 1º nível (LB p. 25). Escolha um nível maior se o mestre pedir: o app soma PV e PM de cada nível, libera as habilidades da tabela da classe, abre uma vaga de poder por nível a partir do 2º, aumenta magias e círculos e troca os 4d6 PP pelo dinheiro da Tabela 3-1.';
    const vagas = ficha.classe ? ficha.vagasNivel.length : n - 1;
    return `${n}º nível, patamar ${ficha.patamar}. São ${vagas} vaga${vagas !== 1 ? 's' : ''} de poder (uma por nível a partir do 2º nível na classe, de classe ou geral), treino +${ficha.treinoBonus} nas perícias e o dinheiro inicial da Tabela 3-1 (LB p. 96). Para multiclasse, escolha a classe de cada nível no passo Classe (LB p. 25).`;
  }

  // ---------- passo: início ----------
  function passoInicio() {
    const andamento = estado.raca || estado.classe || estado.origem;
    const quem = [ficha.raca && ficha.raca.nome, ficha.classe && ficha.rotuloClasses, ficha.origem && ficha.origem.nome].filter(Boolean).join(', ');
    return moldura('inicio', 'Crie um herói de Ghanor',
      'O app segue os oito passos do livro básico (LB p. 14), aplica sozinho o que a raça, a classe e a origem concedem e, no fim, preenche a ficha oficial em PDF editável.',
      `${andamento ? `<div class="nota ok">${ic('check')}<div>Você tem uma ficha em andamento${estado.descricao.personagem ? `: <strong>${esc(estado.descricao.personagem)}</strong>` : ''} (${esc(quem)}). É só seguir pelos passos.</div></div>` : ''}
      <h2 class="secao">Livros</h2>
      <label class="check"><input type="checkbox" data-mudar="db" ${comDB() ? 'checked' : ''}> Usar a <em>Dragão Brasil Especial Ghanor</em></label>
      <p class="dica" style="margin-top:6px">Acrescenta as raças cambionte e nefilim, a tradição Primal, os santos Cyrilla, Lara, N e Ruff e sete magias novas. As distinções da revista ainda não estão no app.</p>
      <h2 class="secao">Nível do personagem</h2>
      ${seletorNivel()}
      <p class="dica" style="margin-top:10px">${esc(textoNivel())}</p>
      <h2 class="secao">Fichas guardadas</h2>
      <p class="dica">Tudo o que você escolhe fica salvo neste navegador. Para levar a ficha a outro computador, use <strong>Salvar</strong> no topo e abra o arquivo lá.</p>
      <div class="exportar"><button class="btn" data-acao="abrir">${ic('abrir')}Abrir ficha salva</button><button class="btn" data-acao="nova">${ic('novo')}Começar do zero</button></div>`);
  }

  // ---------- passo: atributos ----------
  function passoAtributos() {
    const a = estado.atributos;
    const temRaca = !!ficha.raca;
    // raça (e mutações) numa coluna; poderes (Aumento de Atributo) e itens mágicos em outra
    const DA_RACA = ['raca', 'habilidade-raca', 'mutacao'];
    const partes = (k, daRaca) => ficha.atrDetalhe[k].filter((x) => x.tipo !== 'base' && DA_RACA.includes(x.tipo) === daRaca);
    const modRaca = (k) => partes(k, true).reduce((t, x) => t + x.v, 0);
    const colRaca = (k) => (temRaca ? `<span class="mod-raca">${modRaca(k) ? sinal(modRaca(k)) : '—'}</span>` : '<span class="pag">—</span>');
    const temOutros = R.ATRS.some((k) => partes(k, false).length);
    const colOutros = (k) => { if (!temOutros) return ''; const xs = partes(k, false); const v = xs.reduce((t, x) => t + x.v, 0); return `<td>${xs.length ? `<span class="mod-raca" title="${esc(xs.map((x) => x.de + ' ' + sinal(x.v)).join(', '))}">${sinal(v)}</span><small class="pag atr-de">${esc(xs.map((x) => x.de).join(', '))}</small>` : '<span class="pag">—</span>'}</td>`; };
    const thOutros = temOutros ? '<th>Poderes e itens</th>' : '';
    const final = (k) => `<span class="final">${esc(String(ficha.atributos[k]).replace('-', '–'))}</span>`;
    const seg = `<div class="segmentos" role="group" aria-label="Como gerar os atributos">${[['pontos', 'Compra de pontos'], ['rolagem', 'Rolagem'], ['livre', 'Valores livres']].map(([k, n]) => `<button data-acao="metodo" data-v="${k}" aria-pressed="${a.metodo === k}" data-foco="met-${k}">${n}</button>`).join('')}</div>`;
    let corpo = '';
    if (a.metodo === 'pontos') {
      const gastos = ficha.pontosGastos;
      const pips = Array.from({ length: Math.max(10, gastos) }, (_, i) => `<i class="${i < Math.min(gastos, 10) ? 'cheio' : i < gastos ? 'excesso' : ''}"></i>`).join('');
      corpo = `<p class="dica" style="margin-top:14px">Todos começam em 0 e você tem 10 pontos. Custos: 1 → 1 ponto, 2 → 2, 3 → 4, 4 → 7. Baixar um atributo para –1 devolve 1 ponto (LB p. 15).</p>
        <div class="pontos-barra"><div class="pips" aria-hidden="true">${pips}</div><span class="contador ${gastos === 10 ? 'ok' : 'falta'}">${gastos} de 10 pontos</span></div>
        <table class="atributos-tabela"><thead><tr><th>Atributo</th><th>Valor</th><th>Custo</th><th>Raça</th>${thOutros}<th>Final</th></tr></thead><tbody>
        ${R.ATRS.map((k) => {
          const v = a.base[k];
          const custo = R.CUSTO_PONTOS[v];
          const podeMais = v < 4 && gastos - custo + R.CUSTO_PONTOS[v + 1] <= 10;
          return `<tr><td class="atr-nome">${R.NOME_ATR[k]}<small>${R.ABREV[k]}</small></td>
            <td><span class="passador"><button data-acao="atr-menos" data-atr="${k}" ${v <= -1 ? 'disabled' : ''} aria-label="Diminuir ${R.NOME_ATR[k]}" data-foco="m-${k}">${ic('menos')}</button><output class="num">${String(v).replace('-', '–')}</output><button data-acao="atr-mais" data-atr="${k}" ${podeMais ? '' : 'disabled'} aria-label="Aumentar ${R.NOME_ATR[k]}" data-foco="p-${k}">${ic('mais')}</button></span></td>
            <td class="num">${custo}</td><td>${colRaca(k)}</td>${colOutros(k)}<td>${final(k)}</td></tr>`;
        }).join('')}</tbody></table>`;
    } else if (a.metodo === 'rolagem') {
      const rol = a.rolagens || [];
      const dados = a.rolagensDados || [];
      const completos = rol.filter((n) => n != null).length === 6;
      const soma = rol.reduce((s, n) => s + (n == null ? 0 : R.converterRolagem(n)), 0);
      const usados = Object.values(a.atribuicao).filter((x) => x != null);
      corpo = `<p class="dica" style="margin-top:14px">Role 4d6, descarte o menor e some os outros três, seis vezes. Cada total vira um atributo pela Tabela 1-1; distribua como quiser. Se a soma der menos de 6, role de novo o menor valor (LB p. 15).</p>
        <div class="exportar"><button class="btn primario" data-acao="rolar-tudo" data-foco="rolar">${ic('dado')}${rol.length ? 'Rolar tudo de novo' : 'Rolar 4d6 seis vezes'}</button>
        ${completos && soma < 6 ? `<button class="btn" data-acao="rolar-menor" data-foco="rolar-menor">${ic('dado')}Rolar de novo o menor valor</button>` : ''}</div>
        ${rol.length ? `<div class="rolagens">${rol.map((n, i) => `<div class="rolagem ${usados.includes(i) ? 'usada' : ''}"><b class="num">${n == null ? '?' : n}</b>${dados[i] ? `<span class="dados">${dados[i].map((d, j) => (j === 3 ? `<s>${d}</s>` : d)).join(' ')}</span>` : '<span class="dados">à mão</span>'}<span class="conv">${n == null ? '' : sinal(R.converterRolagem(n))}</span></div>`).join('')}</div>
        ${completos ? `<p class="dica">Soma dos atributos: <strong class="num">${sinal(soma)}</strong>${soma < 6 ? ' (menos de 6: role de novo o menor)' : ''}</p>` : ''}` : ''}
        <details style="margin:10px 0" ${rol.length && !dados.length ? 'open' : ''}><summary class="btn discreto">Rolou com dados de verdade? Digite os seis totais</summary>
          <div class="rolagens-manuais" style="margin-top:10px">${Array.from({ length: 6 }, (_, i) => `<input type="number" min="3" max="18" inputmode="numeric" aria-label="Rolagem ${i + 1}" value="${rol[i] == null ? '' : rol[i]}" data-mudar="rolagem-manual" data-i="${i}" data-foco="rm-${i}">`).join('')}</div></details>
        ${rol.length ? `<table class="atributos-tabela"><thead><tr><th>Atributo</th><th>Valor rolado</th><th>Raça</th>${thOutros}<th>Final</th></tr></thead><tbody>
        ${R.ATRS.map((k) => `<tr><td class="atr-nome">${R.NOME_ATR[k]}<small>${R.ABREV[k]}</small></td>
          <td><select data-mudar="atribuir" data-atr="${k}" aria-label="Valor de ${R.NOME_ATR[k]}" style="max-width:150px" data-foco="at-${k}"><option value="">—</option>${rol.map((n, i) => (n == null ? '' : `<option value="${i}" ${a.atribuicao[k] === i ? 'selected' : ''}>${n} (${sinal(R.converterRolagem(n))})${usados.includes(i) && a.atribuicao[k] !== i ? ' · em uso' : ''}</option>`)).join('')}</select></td>
          <td>${colRaca(k)}</td>${colOutros(k)}<td>${final(k)}</td></tr>`).join('')}</tbody></table>` : ''}`;
    } else {
      corpo = `<p class="dica" style="margin-top:14px">Para quando o mestre define os atributos ou usa outra regra. Digite os valores antes da raça.</p>
        <table class="atributos-tabela"><thead><tr><th>Atributo</th><th>Valor</th><th>Raça</th>${thOutros}<th>Final</th></tr></thead><tbody>
        ${R.ATRS.map((k) => `<tr><td class="atr-nome">${R.NOME_ATR[k]}<small>${R.ABREV[k]}</small></td><td><input type="number" min="-5" max="10" style="width:84px" value="${a.base[k]}" data-mudar="livre" data-atr="${k}" aria-label="${R.NOME_ATR[k]}" data-foco="lv-${k}"></td><td>${colRaca(k)}</td>${colOutros(k)}<td>${final(k)}</td></tr>`).join('')}</tbody></table>`;
    }
    return moldura('atributos', 'Atributos', 'Força, Destreza, Constituição, Inteligência, Sabedoria e Carisma. O valor já é o modificador: 0 é a média humana e 5 já é heroico.', seg + corpo + (temRaca ? '' : `<p class="dica" style="margin-top:12px">Os ajustes de raça aparecem aqui depois do passo Raça.</p>`));
  }

  // ---------- passo: raça ----------
  function passoRaca() {
    const racas = D.racas.filter((r) => comDB() || r.fonte !== 'DB');
    const r = D.racasPorId[estado.raca];
    const lista = racas.map((x) => `<button class="opcao" data-acao="raca" data-id="${x.id}" aria-pressed="${x.id === estado.raca}" data-foco="raca-${x.id}"><span class="nome">${esc(x.nome)}</span>${fonteTag(x.fonte)}<span class="resumo">${esc(x.atributos)}</span></button>`).join('');
    let det;
    if (!r) det = vazio('Escolha uma raça na lista', 'Cada raça ajusta atributos e traz habilidades próprias. Clique numa delas para ler as regras; dá para trocar quando quiser.');
    else {
      const fontesRaca = ficha.fontes.filter((f) => f.chave === 'raca' || f.chave.startsWith('raca.') || f.chave.startsWith('mutacao.'));
      const escolhas = [];
      fontesRaca.forEach((f) => f.escolhas.forEach((e) => {
        if (e.tipo === 'mutacoes') escolhas.push(controleMutacoes(r, e));
        else escolhas.push(controleEscolha(e, f));
      }));
      det = `<article class="detalhe ${ui.entrar ? '' : 'sem-anim'}">
        <h2>${esc(r.nome)}</h2><div class="sub">${r.fonte === 'DB' ? 'Dragão Brasil Especial Ghanor' : 'Livro básico'}, p. ${esc(r.pagina)}</div>
        <div class="desc regra">${md(r.descricao)}</div>
        <dl class="fatos"><div><dt>Atributos</dt><dd>${esc(r.atributos)}</dd></div><div><dt>Deslocamento</dt><dd>${dec(deslocRaca())}m</dd></div><div><dt>Tamanho</dt><dd>${esc(ficha.tamanho)}</dd></div></dl>
        ${r.habilidades.map((h) => `<h3>${esc(h.nome)}${pag(r.fonte, h.pagina)}</h3><div class="regra">${md(h.texto)}</div>`).join('')}
        ${escolhas.length ? `<div class="escolhas-bloco"><h3>Suas escolhas</h3>${escolhas.join('')}</div>` : ''}
      </article>`;
    }
    return moldura('raca', 'Raça', 'A raça ajusta os atributos e dá habilidades. O app aplica tudo sozinho; aqui você só faz as escolhas que a raça pede.',
      `<div class="mestre-detalhe"><div class="opcoes" data-rolagem="lista-raca" role="group" aria-label="Raças">${lista}</div>${det}</div>`);
  }
  function deslocRaca() {
    const base = ficha.efeitos.filter((e) => e.t === 'deslocBase').reduce((m, e) => e.v, 9);
    return base + ficha.efeitos.filter((e) => e.t === 'desloc').reduce((s, e) => s + (e.v || 0), 0);
  }
  function controleMutacoes(r, e) {
    const sel = estado.escolhas[e.chave] || [];
    return `<h3>Mutações ${contador(sel.length, e.quantidade)}</h3><p class="dica">Escolha ${e.quantidade} (LB p. 23).</p>
      <div class="lista-itens">${r.mutacoes.map((m) => {
        const on = sel.includes(m.id);
        const cheio = !on && sel.length >= e.quantidade;
        const sub = on ? ficha.fontes.filter((f) => f.chave === 'mutacao.' + m.id).flatMap((f) => f.escolhas.map((x) => controleEscolha(x, f))).join('') : '';
        return `<div class="it ${on ? 'marcado' : ''}"><div class="it-linha"><button class="marcador" data-acao="lista" data-chave="${e.chave}" data-v="${m.id}" data-max="${e.quantidade}" aria-pressed="${on}" ${cheio ? 'disabled' : ''} aria-label="${esc(m.nome)}" data-foco="mut-${m.id}">${ic('check')}</button><span class="titulo">${esc(m.nome)}</span><span class="meta">${esc(m.resumo || '')}</span></div>
          <div class="texto-regra">${md(m.texto)}${sub ? `<div class="escolhas-bloco" style="margin-top:8px;padding-top:8px">${sub}</div>` : ''}</div></div>`;
      }).join('')}</div>`;
  }

  // ---------- passo: classe ----------
  function passoClasse() {
    const c = D.classesPorId[estado.classe];
    // na multiclasse, cada classe da ficha mostra quantos níveis tem (clicar troca só a classe do 1º nível)
    const nvTag = (x) => { const q = ficha.multiclasse ? ficha.progressao.niveis[x.id] || 0 : 0; return q ? `<span class="nv-tag" title="${q} níve${q > 1 ? 'is' : 'l'} de ${esc(x.nome.toLowerCase())} na ficha">${q} nív.</span>` : ''; };
    const lista = D.classes.map((x) => `<button class="opcao" data-acao="classe" data-id="${x.id}" aria-pressed="${x.id === estado.classe}" data-foco="classe-${x.id}"><span class="nome">${esc(x.nome)}</span>${nvTag(x)}<span class="resumo">${esc(x.atributo)} · PV ${x.pv1} · ${x.pmNivel} PM por nível</span></button>`).join('');
    let det;
    if (!c) det = vazio('Escolha uma classe na lista', 'A classe define PV, PM, perícias, proficiências e as habilidades de cada nível.');
    else {
      const n = ficha.nivel;
      const multi = ficha.multiclasse;
      const nc = ficha.progressao.niveis[c.id] || 1;
      const ou = c.ou.map((par) => par.map(nomePer).join(' ou '));
      const pers = [...c.fixas.map(nomePer), ...ou].join(', ') + ` e mais ${c.quantidade} entre: ${c.lista.map(nomePer).join(', ')}`;
      const profs = ['armas simples', 'armaduras leves', ...c.proficiencias.map((p) => (R.PROFICIENCIAS[p] || p).toLowerCase())].join(', ');
      const principal = `<article class="detalhe ${ui.entrar ? '' : 'sem-anim'}">
        <h2>${esc(c.nome)}${multi ? ` <small>${nc} níve${nc > 1 ? 'is' : 'l'} · classe do 1º nível</small>` : ''}</h2><div class="sub">Livro básico, p. ${esc((c.habilidades[0] || {}).pagina || '')}</div>
        <div class="desc regra">${md(c.descricao)}</div>
        <dl class="fatos">
          <div><dt>Pontos de vida</dt><dd>${c.pv1} + Con no 1º nível, ${c.pvNivel} + Con nos seguintes</dd></div>
          <div><dt>Pontos de mana</dt><dd>${c.pmNivel} por nível</dd></div>
          <div><dt>Atributo-chave</dt><dd>${esc(c.atributo)}</dd></div>
          ${c.magias ? `<div><dt>Magias</dt><dd>${c.magias.iniciais} no 1º nível, +1 ${c.magias.aprende === 'par' ? 'a cada nível par' : 'por nível'}; círculos no ${c.magias.circulos.map((k) => k + 'º').join(', ')}</dd></div>` : ''}
          ${n > 1 && ficha.pv != null ? `<div class="destaque"><dt>${multi ? `Personagem de ${n}º nível` : `No ${n}º nível`}</dt><dd>${ficha.pv} PV · ${ficha.pm} PM${ficha.conjurador ? ` · ${ficha.circuloMax}º círculo` : ''}</dd></div>` : ''}
        </dl>
        ${n > 1 ? trilhaNiveis(c) : ''}
        ${c.nota ? `<div class="nota info">${ic('info')}<div>${esc(c.nota)}</div></div>` : ''}
        <h3>Perícias</h3><p class="regra">${esc(pers)}.</p>
        <h3>Proficiências</h3><p class="regra">${esc(profs[0].toUpperCase() + profs.slice(1))}.</p>
        ${blocoHabilidades(c, nc)}
      </article>`;
      det = `<div class="pilha-classes">${principal}${ficha.classes.filter((x) => x.classe.id !== c.id).map((x) => artigoMulticlasse(x.classe, x.nivel)).join('')}</div>`;
    }
    return moldura('classe', 'Classe', 'A profissão de aventureiro. Ela define PV, PM, perícias treinadas, proficiências e as habilidades de cada nível.',
      `<div class="mestre-detalhe"><div class="opcoes" data-rolagem="lista-classe" role="group" aria-label="Classe do 1º nível">${lista}</div>${det}</div>`);
  }
  /** Classe de cada nível de personagem (multiclasse, LB p. 25). O 1º nível é sempre da classe escolhida na lista. */
  function trilhaNiveis(principal) {
    const pr = ficha.progressao;
    const cel = (k) => {
      const cid = pr.porNivel[k];
      const nome = D.classesPorId[cid].nome;
      const nk = pr.nivelNaClasse[k];
      const troca = cid !== principal.id;
      if (k === 1) return `<div class="nv-cel fixo"><span class="nv-k">1º</span><span class="nv-classe">${esc(nome)}</span><small>classe da lista</small></div>`;
      return `<label class="nv-cel ${troca ? 'troca' : ''} ${troca && nk === 1 ? 'entrada' : ''}"><span class="nv-k">${k}º</span><select data-mudar="classe-nivel" data-k="${k}" aria-label="Classe do ${k}º nível" data-foco="cn-${k}">${D.classes.map((x) => `<option value="${x.id}" ${x.id === cid ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select><small>${nk}º de ${esc(nome.toLowerCase())}</small></label>`;
    };
    return `<section class="trilha" aria-labelledby="trilha-tit">
      <div class="trilha-cab"><h3 id="trilha-tit">Classe de cada nível</h3><span class="trilha-total">${esc(ficha.rotuloClasses)}${pr.multiclasse ? ` · personagem de ${ficha.nivel}º nível` : ''}</span>${pr.multiclasse ? `<button class="btn peq discreto" data-acao="sem-multiclasse" data-foco="sem-mc">Tudo ${esc(principal.nome.toLowerCase())}</button>` : ''}</div>
      <p class="dica">Ao subir de nível dá para entrar em outra classe (multiclasse, LB p. 25). O 1º nível da classe nova traz as habilidades de 1º nível dela e os PV de um nível seguinte, não os iniciais, mas não traz perícias nem proficiências. Os PM das classes se somam, e o poder de classe dela começa no 2º nível nela.</p>
      <div class="trilha-niveis">${Array.from({ length: ficha.nivel }, (_, i) => cel(i + 1)).join('')}</div>
    </section>`;
  }
  /** Classe que entrou por multiclasse: PV e PM dela, escolhas e habilidades até o nível nela. */
  function artigoMulticlasse(c, nc) {
    const entrou = ficha.progressao.porNivel.indexOf(c.id);
    return `<article class="detalhe secundaria sem-anim" id="mc-${c.id}">
      <h2>${esc(c.nome)} <small>${nc} níve${nc > 1 ? 'is' : 'l'} · multiclasse</small></h2><div class="sub">Livro básico, p. ${esc((c.habilidades[0] || {}).pagina || '')} · entrou no ${entrou}º nível de personagem</div>
      <dl class="fatos">
        <div><dt>Pontos de vida</dt><dd>${c.pvNivel} + Con por nível, já no 1º</dd></div>
        <div><dt>Pontos de mana</dt><dd>${c.pmNivel} por nível, somados aos outros</dd></div>
        <div><dt>Perícias e proficiências</dt><dd>Nenhuma desta classe</dd></div>
        ${c.magias ? `<div><dt>Magias</dt><dd>${c.magias.iniciais} no 1º nível dela, +1 ${c.magias.aprende === 'par' ? 'a cada nível par' : 'por nível'} nela</dd></div>` : ''}
      </dl>
      ${c.nota ? `<div class="nota info">${ic('info')}<div>${esc(c.nota)}</div></div>` : ''}
      ${blocoHabilidades(c, nc)}
    </article>`;
  }
  /** Escolhas da classe, habilidades até o nível nela, vagas de poder e tabela de progressão. */
  function blocoHabilidades(c, nc) {
    const multi = ficha.multiclasse;
    const deC = multi ? ' de ' + c.nome.toLowerCase() : '';
    const escolhas = [];
    if (c.id === 'clerigo') escolhas.push(escolhaSanto());
    if (c.id === 'mago') escolhas.push(escolhaTradicao());
    ficha.fontes.filter((f) => f.tipo === 'classe' && f.classeId === c.id).forEach((f) => f.escolhas.filter((e) => !['santo', 'tradicao'].includes(e.tipo)).forEach((e) => escolhas.push(controleEscolha(e, f))));
    const nomeHab = (h) => h.nome.replace('<Santo>', ficha.santo ? ficha.santo.nome : 'um Santo');
    const habs = c.habilidades.filter((h) => h.desde <= nc && !h.poder).map((h) => {
      const f = ficha.fontes.find((x) => x.tipo === 'habilidade-classe' && x.classeId === c.id && x.habId === h.id) || {};
      const varia = typeof h.resumo === 'function';
      const esc_ = (f.escolhas || []).map((e) => controleEscolha(e, f)).join('');
      return `<section class="hab"><div class="hab-cab"><h3>${esc(nomeHab(h))}</h3>${h.desde > 1 ? `<span class="tag-nivel">${h.desde}º nível${esc(deC)}</span>` : ''}${pag('LB', h.pagina)}</div>
        ${f.resumo ? `<p class="hab-agora">${varia && nc > 1 ? `<b>No ${nc}º nível${esc(deC)}:</b> ` : ''}${esc(f.resumo)}</p>` : ''}
        ${esc_ ? `<div class="escolhas-bloco hab-escolhas">${esc_}</div>` : ''}
        <details data-id="hab-${c.id}-${h.id}"><summary>Texto do livro</summary><div class="regra">${md(h.texto)}</div></details></section>`;
    }).join('');
    const poderHab = c.habilidades.find((h) => h.poder);
    const futuras = c.habilidades.filter((h) => h.desde > nc && !h.poder);
    const vagas = ficha.vagasNivel.filter((k) => ficha.progressao.porNivel[k] === c.id).length;
    return `${escolhas.length ? `<div class="escolhas-bloco">${escolhas.join('')}</div>` : ''}
      <h2 class="secao">Habilidades ${nc > 1 ? `até o ${nc}º nível` : 'do 1º nível'}${esc(deC)}</h2>
      ${habs}
      ${poderHab ? `<div class="nota info">${ic('info')}<div><strong>${esc(nomeHab(poderHab))}</strong> (LB p. ${esc(poderHab.pagina)}): um poder por nível a partir do 2º nível${esc(deC)}, ou um poder geral no lugar. ${vagas ? `Você tem ${vagas} vaga${vagas > 1 ? 's' : ''}. ${irBtn('poderes', 'Escolher no passo Poderes')}` : `${multi ? `Com ${nc} nível${deC}` : 'No 1º nível'} ainda não há vaga.`}</div></div>` : ''}
      ${futuras.length ? `<p class="dica">Nos próximos níveis${esc(deC)}: ${esc(futuras.map((h) => `${nomeHab(h)} (${h.desde}º)`).join(', '))}.</p>` : ''}
      <details data-id="prog-${c.id}" class="progressao"><summary>Tabela de progressão${esc(deC)} do 1º ao 20º nível</summary>${tabelaProgressao(c, nc, nomeHab)}</details>`;
  }
  /** Tabela da classe: o que entra em cada nível e o que melhora (↑), calculado das próprias habilidades. */
  function tabelaProgressao(c, n, nomeHab) {
    const E = estado.escolhas;
    const val = (x, k) => (typeof x === 'function' ? x(k, E, R.circuloNoNivel(c, k)) : x);
    const poderHab = c.habilidades.find((h) => h.poder);
    const linhas = Array.from({ length: R.NIVEL_MAX }, (_, i) => i + 1).map((k) => {
      const partes = [];
      if (poderHab && k >= poderHab.desde) partes.push(`<span class="pag">${esc(nomeHab(poderHab))}</span>`);
      c.habilidades.filter((h) => !h.poder && h.desde === k).forEach((h) => partes.push(`<strong>${esc(nomeHab(h))}</strong>`));
      c.habilidades.filter((h) => !h.poder && h.desde < k && typeof h.resumo === 'function' && val(h.resumo, k) !== val(h.resumo, k - 1))
        .forEach((h) => partes.push(`${esc(nomeHab(h))} <span class="sobe" title="melhora neste nível">↑</span>`));
      return `<tr class="${k === n ? 'atual' : k > n ? 'futuro' : ''}"><td class="n">${k}º</td><td>${partes.join(', ')}</td></tr>`;
    }).join('');
    return `<div class="rolavel"><table class="tabela progressao"><thead><tr><th class="n">Nível</th><th>Habilidades (↑ = melhora)</th></tr></thead><tbody>${linhas}</tbody></table></div>`;
  }
  function escolhaSanto() {
    const santos = D.santos.filter((s) => comDB() || s.fonte !== 'DB');
    const s = D.santosPorId[estado.escolhas['classe:santo']];
    return `<h3>Santo de devoção</h3><p class="dica">O santo define sua lista de magias, a norma de conduta e o poder concedido. Quem viola a norma perde todos os PM.</p>
      <div class="radio-cartas">${santos.map((x) => `<button class="radio-carta" data-acao="santo" data-id="${x.id}" aria-pressed="${s && s.id === x.id}" data-foco="santo-${x.id}"><b>${esc(x.nome)} ${fonteTag(x.fonte)}</b><span>${esc(x.resumo)}</span></button>`).join('')}</div>
      ${s ? `<div class="regra" style="margin-top:14px"><p><strong>Símbolo sagrado.</strong> ${inline(s.simbolo)}</p><p><strong>Norma.</strong> ${inline(s.norma)}</p><p><strong>Poder concedido.</strong> ${inline(s.poderConcedido)}</p><p class="pag">${s.fonte} p. ${esc(s.pagina)}</p></div>` : ''}`;
  }
  function escolhaTradicao() {
    const trads = D.tradicoes.filter((t) => comDB() || t.fonte !== 'DB');
    const t = D.tradicoesPorId[estado.escolhas['classe:tradicao']];
    const extra = t ? ficha.fontes.filter((f) => f.chave === 'tradicao').flatMap((f) => f.escolhas.map((e) => controleEscolha(e, f))).join('') : '';
    return `<h3>Tradição arcana</h3><p class="dica">A tradição define a lista de magias, um preço e os segredos (o básico vale no 1º nível).</p>
      <div class="radio-cartas">${trads.map((x) => `<button class="radio-carta" data-acao="tradicao" data-id="${x.id}" aria-pressed="${t && t.id === x.id}" data-foco="trad-${x.id}"><b>${esc(x.nome.replace('Tradição ', ''))} ${fonteTag(x.fonte)}</b><span>${esc(x.resumo)}</span></button>`).join('')}</div>
      ${t ? `<div class="regra" style="margin-top:14px">${md(t.descricao)}<p><strong>Preço da magia.</strong> ${inline(t.preco)}</p><p><strong>Segredo básico.</strong> ${inline(t.segredoBasico)}</p><p class="pag">${t.fonte} p. ${esc(t.pagina)}</p></div>${extra}` : ''}`;
  }

  // ---------- passo: origem ----------
  function passoOrigem() {
    const o = D.origensPorId[estado.origem];
    const termo = D.semAcento(ui.buscaOrigem.trim().toLowerCase());
    const origens = D.origens.slice().sort(porNome).filter((x) => !termo || D.semAcento((x.nome + ' ' + x.resumo).toLowerCase()).includes(termo));
    const lista = `<div class="busca">${ic('busca')}<input type="search" placeholder="Buscar origem" aria-label="Buscar origem" value="${esc(ui.buscaOrigem)}" data-digitar="busca-origem" data-foco="busca-origem"></div>
      ${origens.map((x) => `<button class="opcao" data-acao="origem" data-id="${x.id}" aria-pressed="${x.id === estado.origem}" data-foco="origem-${x.id}"><span class="nome">${esc(x.nome)}</span><span class="resumo">${esc(x.resumo)}</span></button>`).join('') || '<p class="dica" style="padding:8px">Nenhuma origem com esse nome.</p>'}`;
    let det = o ? detalheOrigem(o, 'origem') : vazio('Escolha uma origem na lista', 'A origem diz o que você fazia antes de aventurar-se. Ela dá itens e um benefício, que o app aplica sozinho.');
    if (ficha.raca && ficha.raca.id === 'meio-elfo') {
      const o2 = D.origensPorId[estado.escolhas['raca.longa-infancia:origem']];
      det += `<section class="detalhe sem-anim" style="margin-top:20px"><h2 style="font-size:22px">Longa Infância</h2><div class="sub">Meio-elfo: você recebe o benefício de uma segunda origem (mas não os itens).</div>
        <label class="campo" style="max-width:360px"><span>Segunda origem</span><select data-mudar="origem2" data-foco="origem2"><option value="">Escolha…</option>${D.origens.slice().sort(porNome).map((x) => `<option value="${x.id}" ${o2 && o2.id === x.id ? 'selected' : ''}>${esc(x.nome)}${x.id === estado.origem ? ' (repetir a principal)' : ''}</option>`).join('')}</select></label>
        ${o2 ? detalheOrigem(o2, 'origem2', true) : ''}</section>`;
    }
    return moldura('origem', 'Origem', 'Sua vida antes da aventura. O benefício e os itens entram na ficha automaticamente; aqui ficam só as escolhas que a origem pede.',
      `<div class="mestre-detalhe"><div class="opcoes" data-rolagem="lista-origem" role="group" aria-label="Origens">${lista}</div><div>${det}</div></div>`);
  }
  function detalheOrigem(o, chave, embutido) {
    const fonte = ficha.fontes.find((f) => f.chave === chave);
    const repetida = !!(fonte && fonte.repetida);
    const aplicado = repetida ? [] : (o.efeitos || []).map(descreverEfeito).filter(Boolean);
    const escolhas = fonte ? fonte.escolhas.map((e) => controleEscolha(e, fonte)).join('') : '';
    const temItemEscolha = !embutido && o.itens.some((it) => it.escolha || it.alternativa || it.livre || it.dinheiro);
    const itensTxt = (G.gerado.origens[o.id] || {}).itens;
    const corpo = `${embutido ? `<h3>${esc(o.nome)}${pag('LB', o.pagina)}</h3>` : `<h2>${esc(o.nome)}</h2><div class="sub">Livro básico, p. ${esc(o.pagina)}</div><div class="desc regra">${md(o.descricao)}</div>`}
      <h3>Benefício</h3><div class="regra">${md(o.beneficio)}</div>
      ${!embutido && itensTxt ? `<h3>Itens</h3><div class="regra">${md(itensTxt)}</div>` : ''}
      ${aplicado.length ? `<div class="nota ok">${ic('check')}<div>Já aplicado na ficha: ${esc(aplicado.join('; '))}.</div></div>` : ''}
      ${repetida ? `<div class="nota info">${ic('info')}<div>Origem repetida. A Longa Infância não proíbe escolher a mesma origem (LB p. 22), mas é a mesma habilidade: os bônus fixos já contam pela primeira vez e não acumulam (LB p. 183). ${fonte.escolhas.length ? 'Valem só as escolhas abaixo, que precisam ser diferentes das da primeira vez.' : 'Esta origem não tem escolhas, então a segunda vez não muda nada na ficha.'}</div></div>` : ''}
      ${o.nota ? `<div class="nota info">${ic('info')}<div>${esc(o.nota)}</div></div>` : ''}
      ${escolhas ? `<div class="escolhas-bloco">${escolhas}</div>` : ''}
      ${temItemEscolha ? `<div class="nota info">${ic('info')}<div>Os itens com escolha (arma, item livre, dinheiro) ficam no passo Equipamento. ${irBtn('equipamento')}</div></div>` : ''}`;
    return embutido ? corpo : `<article class="detalhe ${ui.entrar ? '' : 'sem-anim'}">${corpo}</article>`;
  }

  // ---------- passo: perícias ----------
  function passoPericias() {
    const c = ficha.classe;
    if (!c) return moldura('pericias', 'Perícias', '', vazio('Escolha a classe primeiro', 'As perícias treinadas começam pela classe.', irBtn('classe')));
    const E = estado.escolhas;
    const blocos = [];
    const grupoClasse = (x) => x.fonte.chave === 'classe.pericias';
    // automáticas
    const auto = ficha.efeitos.filter((x) => x.t === 'treino' && !(x.fonte.chave === 'classe.pericias' && !x.fixa) && x.fonte.chave !== 'int.pericias' && x.fonte.chave !== 'raca.versatil' && !(x.fonte.chave === 'classe.pericias' && x.fixa && c.ou.some((par) => par.includes(x.p))));
    blocos.push(`<h2 class="secao">Já treinadas</h2><p class="dica">Vêm da classe, da raça e da origem. Se a origem repete uma perícia que você já tem, ela vira +2 nessa perícia (LB p. 63).</p>
      <div class="chips">${agruparTreino(auto, c).map((g) => `<span class="chip fixa">${esc(nomePer(g.p))} <small>${esc(g.de.join(', '))}${g.de.length > 1 ? ' · +2' : ''}</small></span>`).join('') || '<span class="dica">Nenhuma ainda.</span>'}</div>`);
    // "ou"
    c.ou.forEach((par, i) => {
      const v = E['classe:ou' + i];
      blocos.push(`<h2 class="secao">${esc(par.map(nomePer).join(' ou '))}</h2><div class="chips">${par.map((p) => {
        const motivo = v !== p ? treinadaFora(p, (x) => grupoClasse(x) && x.fixa) : null;
        return `<button class="chip" data-acao="escolha" data-chave="classe:ou${i}" data-v="${p}" aria-pressed="${v === p}" ${motivo ? 'disabled' : ''} data-foco="ou${i}-${p}">${v === p ? ic('check') : ''}${esc(nomePer(p))}${motivo ? ` <small>(${esc(motivo)})</small>` : ''}</button>`;
      }).join('')}</div>`);
    });
    // de classe
    const selC = E['classe:pericias'] || [];
    blocos.push(`<h2 class="secao">Perícias de ${esc(c.nome.toLowerCase())} ${contador(selC.length, c.quantidade)}</h2>
      ${chipsPericias('classe:pericias', c.lista, c.quantidade, selC, (x) => grupoClasse(x) && !x.fixa)}${oficioEsp('classe:pericias', selC)}`);
    // por Int
    const selI = E['int:pericias'] || [];
    const qI = ficha.qtdInt;
    blocos.push(`<h2 class="secao">Por Inteligência ${qI > 0 ? contador(selI.length, qI) : ''}</h2>
      ${qI > 0 ? `<p class="dica">Sua Inteligência é ${ficha.atributos.int}: escolha ${qI} perícia${qI > 1 ? 's' : ''} qualquer.</p>${chipsPericias('int:pericias', D.pericias.map((p) => p.id), qI, selI, (x) => x.fonte.chave === 'int.pericias')}${oficioEsp('int:pericias', selI)}`
        : `<p class="dica">Sua Inteligência é ${String(ficha.atributos.int).replace('-', '–')}: nenhuma perícia extra.${selI.length ? ' <button class="btn peq" data-acao="limpar" data-chave="int:pericias">Desmarcar as escolhidas</button>' : ''}</p>`}`);
    // Versátil
    if (ficha.raca && ficha.raca.id === 'humano') {
      const v = E['raca.versatil:versatil'] || { pericias: [] };
      const max = v.troca ? 1 : 2;
      blocos.push(`<h2 class="secao">Versátil <small>humano, LB p. 17</small> ${contador((v.pericias || []).length, max)}</h2>
        <label class="check" style="margin-bottom:6px"><input type="checkbox" data-mudar="versatil-troca" ${v.troca ? 'checked' : ''}> Trocar uma das perícias por um poder geral (escolhido no passo Poderes)</label>
        ${chipsPericias('raca.versatil:versatil', D.pericias.map((p) => p.id), max, v.pericias || [], (x) => x.fonte.chave === 'raca.versatil', 'pericias')}${oficioEsp('raca.versatil:versatil', v.pericias || [], 'pericias')}`);
    }
    // Especialista (também quando o ladino entrou por multiclasse)
    if (ficha.progressao.ordem.includes('ladino')) {
      const v = E['classe:especialista'] || [];
      const q = Math.max(0, ficha.atributos.int);
      blocos.push(`<h2 class="secao">Especialista <small>ladino, LB p. 50</small> ${q ? contador(v.length, q) : ''}</h2>
        <p class="dica">Escolha perícias treinadas em número igual à sua Inteligência. Nelas você pode gastar 1 PM para dobrar o bônus de treinamento (+${ficha.treinoBonus} vira +${ficha.treinoBonus * 2}). Não vale em testes de ataque. Na ficha em PDF elas ficam marcadas com um ponto.</p>
        ${q ? chipsLista({ chave: 'classe:especialista', opcoes: ficha.treinadas.map((p) => ({ v: p, n: nomePer(p) })), max: q, valor: v }) : '<p class="dica">Com Inteligência 0 ou menos, nenhuma.</p>'}`);
    }
    // tabela
    blocos.push(`<h2 class="secao">Resultado</h2><div class="rolavel"><table class="tabela"><thead><tr><th>Perícia</th><th class="n">Total</th><th class="n">½ nível</th><th class="n">Atributo</th><th class="n">Treino</th><th class="n">Outros</th><th>Treinada por</th></tr></thead><tbody>
      ${ficha.pericias.map((p) => `<tr class="${p.utilizavel ? '' : 'apagada'}"><td>${esc(p.nome)}${p.somenteTreinada ? ' <span class="pag" title="Somente treinada">✶</span>' : ''}${ficha.especialistas.includes(p.id) ? ` <span class="tag-nivel" title="Especialista (LB p. 50): 1 PM dobra o treino, +${p.treino} vira +${p.treino * 2}">especialista</span>` : ''}</td><td class="n total">${p.utilizavel ? sinal(p.total) : '—'}</td><td class="n">${p.metadeNivel}</td><td class="n">${sinal(p.atrValor)} <span class="pag">${R.ABREV[p.atributo]}</span></td><td class="n">${p.treino ? '+' + p.treino : ''}</td><td class="n" title="${esc(p.detalhes.map((d) => d.de + ' ' + sinal(d.v)).join('; '))}">${p.outros ? sinal(p.outros) : ''}</td><td class="pag">${esc(p.fonteTreino ? p.fonteTreino.replace('Perícias de ', '').replace('Perícias por Inteligência', 'Inteligência') : '')}</td></tr>`).join('')}
      </tbody></table></div><p class="dica" style="margin-top:6px">✶ Somente treinada: sem treino, não pode ser usada.</p>`);
    return moldura('pericias', 'Perícias', `Perícia = metade do nível + atributo + treino. No ${ficha.nivel}º nível: metade do nível ${Math.floor(ficha.nivel / 2)}, treino +${ficha.treinoBonus} (+2 do 1º ao 6º, +4 do 7º ao 14º, +6 do 15º em diante). Marque as que a classe e a Inteligência deixam escolher.`, blocos.join(''));
  }
  function agruparTreino(efs, c) {
    const grupos = [];
    efs.forEach((x) => {
      const de = x.fonte.chave === 'classe.pericias' ? c.nome : x.fonte.nome.replace(' (Longa Infância)', '');
      const g = grupos.find((y) => y.p === x.p);
      if (g) { if (!g.de.includes(de)) g.de.push(de); } else grupos.push({ p: x.p, de: [de] });
    });
    return grupos;
  }
  function chipsPericias(chave, ids, max, sel, ehDoGrupo, sub) {
    const opcoes = ids.map((id) => ({ v: id, n: nomePer(id) })).sort((a, b) => a.n.localeCompare(b.n, 'pt'));
    const selBase = sel.map((s) => s.split(':')[0]);
    return `<div class="chips">${opcoes.map((o) => {
      const on = selBase.includes(o.v);
      const motivo = !on && o.v !== 'oficio' ? treinadaFora(o.v, ehDoGrupo) : null;
      const cheio = !on && sel.length >= max;
      return `<button class="chip" data-acao="pericia" data-chave="${chave}" data-v="${o.v}" data-max="${max}" ${sub ? `data-sub="${sub}"` : ''} aria-pressed="${on}" ${motivo || cheio ? 'disabled' : ''} data-foco="${chave}|${o.v}">${on ? ic('check') : ''}${esc(o.n)}${motivo ? ` <small>(${esc(motivo)})</small>` : ''}</button>`;
    }).join('')}</div>`;
  }
  function oficioEsp(chave, sel, sub) {
    const of = sel.find((s) => s.startsWith('oficio:'));
    if (!of) return '';
    return `<label class="campo" style="max-width:320px;margin-top:8px"><span>Qual ofício?</span><input type="text" list="lista-oficios" value="${esc(of.split(':')[1])}" data-mudar="oficio-esp" data-chave="${chave}" ${sub ? `data-sub="${sub}"` : ''} data-antigo="${esc(of)}" data-foco="of-${chave}"></label>`;
  }

  // ---------- passo: poderes ----------
  const GRUPOS = { combate: 'Combate', destino: 'Destino', fabricacao: 'Fabricação', magia: 'Magia' };
  const FONTES_PODER = { classe: 'De classe', geral: 'Gerais', mutacao: 'Mutações' };
  /** Vagas do 1º nível: as que a raça e a origem dão. */
  function vagasDePoder() {
    const vagas = [];
    ficha.fontes.forEach((f) => f.escolhas.forEach((e) => {
      if (e.tipo === 'poder') vagas.push({ id: e.chave, chave: e.chave, k: 1, rotulo: e.rotulo || 'Poder geral', grupo: e.grupo || null, de: 'vem de ' + f.nome, valor: estado.escolhas[e.chave], fontes: ['geral'] });
      if (e.tipo === 'versatil' && (estado.escolhas[e.chave] || {}).troca) vagas.push({ id: e.chave + '.poder', chave: e.chave, sub: 'poder', k: 1, rotulo: 'Poder geral (Versátil)', grupo: null, de: 'vem de ' + f.nome, valor: (estado.escolhas[e.chave] || {}).poder, fontes: ['geral'] });
    }));
    return vagas;
  }
  /** Uma vaga por nível, do 2º nível na classe em diante: poder da classe daquele nível, poder geral ou (aberrante) mutação. */
  function vagasDeNivel() {
    const fontes = ['classe', 'geral', ...(ficha.raca && ficha.raca.mutacoes ? ['mutacao'] : [])];
    const pr = ficha.progressao;
    return ficha.vagasNivel.map((k) => {
      const c = D.classesPorId[pr.porNivel[k]];
      return { id: R.chaveVaga(k), chave: R.chaveVaga(k), k, rotulo: `${k}º nível`, grupo: null, de: pr.multiclasse ? `${pr.nivelNaClasse[k]}º de ${c.nome.toLowerCase()} · ${R.patamar(k)}` : R.patamar(k), valor: estado.escolhas[R.chaveVaga(k)], fontes, classe: c };
    });
  }
  function poderDoValor(v, vg) {
    if (!v || !v.id) return null;
    const fonte = v.fonte || vg.fontes[0];
    if (fonte === 'classe') return vg.classe && vg.classe.poderesClassePorId[v.id];
    if (fonte === 'mutacao') return ficha.raca && (ficha.raca.mutacoes || []).find((m) => m.id === v.id);
    return D.poderesPorId[v.id];
  }
  function statusPreReq(p, ignorar, k) {
    if (!p.preRequisito) return { cls: 'ok', icone: 'check', txt: 'Sem pré-requisito', ordem: 0 };
    const r = R.avaliarPreRequisito(p.preRequisito, ficha.contextoNoNivel(k || 1), ignorar);
    const quando = k > 1 ? ` no ${k}º nível` : '';
    if (r.ok === true) return { cls: 'ok', icone: 'check', txt: `Cumpre${quando}: ${p.preRequisito}`, ordem: 0 };
    if (r.ok === false) return { cls: 'nao', icone: 'x', txt: `Falta${quando}: ${r.faltas.join('; ')}`, ordem: 2 };
    return { cls: 'talvez', icone: 'pergunta', txt: 'Confira com o mestre: ' + r.desconhecidos.join('; '), ordem: 1 };
  }
  const rotuloFonte = (fonte, p, vg) => (fonte === 'classe' ? `Poder de ${(vg.classe || ficha.classe).nome.toLowerCase()}` : fonte === 'mutacao' ? 'Mutação' : `Poder geral${GRUPOS[p.grupo] ? ' · ' + GRUPOS[p.grupo] : ''}`);
  const paginaPoder = (fonte, p) => (fonte === 'mutacao' ? 'LB p. ' + ficha.raca.pagina : 'LB p. ' + p.pagina);

  function passoPoderes() {
    if (!(estado.raca && estado.classe && estado.origem)) return moldura('poderes', 'Poderes', '', vazio('Escolha raça, classe e origem antes', 'Os poderes vêm delas e da classe, e os pré-requisitos dependem da ficha montada.'));
    const v1 = vagasDePoder();
    const vn = vagasDeNivel();
    const todas = [...v1, ...vn];
    if (!todas.length) {
      const n1 = ficha.nivel === 1;
      return moldura('poderes', 'Poderes', '', vazio(n1 ? 'Nenhum poder para escolher no 1º nível' : 'Nenhuma vaga de poder ainda', `Com esta combinação não há poder geral no 1º nível. Humanos (Versátil, trocando uma perícia), hobgoblins (Militarista) e as origens Criança da Guerra, Herdeiro e Isolado dão um. ${n1 ? `Os poderes de ${ficha.classe.nome.toLowerCase()} começam no 2º nível.` : 'Os poderes de classe começam no 2º nível em cada classe; o 1º nível de uma classe nova traz as habilidades dela no lugar.'}`, n1 ? `<button class="btn" data-acao="nivel" data-v="2">${ic('mais')}Subir para o 2º nível</button>` : irBtn('classe', 'Ver a classe de cada nível')));
    }
    const vazias = todas.filter((vg) => !(vg.valor && vg.valor.id));
    const abertoId = ui.aberto === null ? (vazias[0] ? vazias[0].id : '') : ui.aberto;
    const ocupados = todas.filter((vg) => vg.valor && vg.valor.id).map((vg) => ({ id: vg.id, poder: vg.valor.id }));
    const feitas = todas.length - vazias.length;
    const barra = `<div class="progresso-vagas"><div class="pv-barra" aria-hidden="true"><i style="transform:scaleX(${(feitas / todas.length).toFixed(3)})"></i></div><span class="contador ${vazias.length ? 'falta' : 'ok'}">${feitas ? `${feitas} de ${todas.length} escolhido${feitas > 1 ? 's' : ''}` : `${todas.length} para escolher`}</span></div>`;
    const html = [];
    if (v1.length) html.push(`<h2 class="secao">Do 1º nível <small>raça e origem</small></h2>${v1.map((vg) => slotPoder(vg, abertoId === vg.id, ocupados)).join('')}`);
    if (vn.length) {
      const temMut = vn[0].fontes.includes('mutacao');
      html.push(`<h2 class="secao">Um por nível <small>LB p. 24</small></h2>
        <p class="dica">${ficha.multiclasse
          ? `Cada nível dá um poder da classe daquele nível, a partir do 2º nível nela, ou, no lugar, um poder geral${temMut ? ' ou uma mutação nova (aberrante, LB p. 23)' : ''}. O 1º nível de uma classe nova não tem vaga: traz as habilidades de 1º nível dela. Um pré-requisito como “6º nível de ${esc(ficha.classe.nome.toLowerCase())}” conta só os níveis nessa classe.`
          : `Cada nível do 2º em diante dá um poder de ${esc(ficha.classe.nome.toLowerCase())} ou, no lugar, um poder geral${temMut ? ' ou uma mutação nova (aberrante, LB p. 23)' : ''}.`} O pré-requisito vale no nível da vaga: o poder do 6º nível não conta para a vaga do 4º. Aumento de Atributo só uma vez por patamar para o mesmo atributo.</p>
        ${vn.map((vg) => slotPoder(vg, abertoId === vg.id, ocupados)).join('')}`);
    }
    return moldura('poderes', 'Poderes', 'O app confere os pré-requisitos com a ficha: ✓ cumpre, ✗ não cumpre, ? o mestre confere. Só uma lista fica aberta por vez.', barra + html.join(''));
  }

  function slotPoder(vg, aberto, ocupados) {
    const val = vg.valor || {};
    const fonteVal = val.fonte || vg.fontes[0];
    const p = poderDoValor(val, vg);
    const attrs = `data-chave="${vg.chave}" ${vg.sub ? `data-sub="${vg.sub}"` : ''}`;
    let corpo = '';
    if (p) {
      const st = statusPreReq(p, p.id, vg.k);
      corpo = `<div class="escolhido"><div class="slot-cab"><strong class="poder-nome">${esc(p.nome)}</strong><span class="tag-fonte ${fonteVal}">${esc(rotuloFonte(fonteVal, p, vg))}</span><span class="prereq ${st.cls}">${ic(st.icone)}${esc(st.txt)}</span></div>
        ${p.parametro ? controleParametro(p, vg, val) : ''}
        <details data-id="pe-${esc(vg.id)}"><summary>ler regra · ${esc(paginaPoder(fonteVal, p))}</summary><div class="regra">${md(p.texto)}</div></details>
        ${aberto ? '' : `<div class="slot-acoes"><button class="btn peq" data-acao="abrir-vaga" data-id="${esc(vg.id)}">Trocar</button><button class="btn peq discreto" data-acao="poder" ${attrs} data-id="">Desfazer</button></div>`}</div>`;
    } else if (!aberto) {
      corpo = `<div class="slot-acoes"><button class="btn primario peq" data-acao="abrir-vaga" data-id="${esc(vg.id)}" data-foco="av-${esc(vg.id)}">${ic('mais')}Escolher poder</button></div>`;
    }
    const picker = aberto ? listaDePoderes(vg, val, p, ocupados) : '';
    return `<div class="slot ${p ? 'cheio' : 'vazio'} ${aberto ? 'aberto' : ''}" id="slot-${esc(vg.id)}"><div class="slot-cab"><h3>${esc(vg.rotulo)}</h3><span class="pag">${esc(vg.de)}</span>${p ? '' : '<span class="slot-falta">vazia</span>'}</div>${corpo}${picker}</div>`;
  }

  function listaDePoderes(vg, val, atual, ocupados) {
    const id = vg.id;
    const fonte = vg.fontes.length > 1 ? (ui.fontePoder[id] || (val.id && val.fonte) || vg.fontes[0]) : vg.fontes[0];
    const termo = D.semAcento((ui.buscaPoder[id] || '').trim().toLowerCase());
    const grupo = vg.grupo || ui.grupoPoder[id] || '';
    const outros = ocupados.filter((o) => o.id !== id).map((o) => o.poder);
    let base;
    if (fonte === 'classe') base = (vg.classe || ficha.classe).poderesClasse;
    else if (fonte === 'mutacao') {
      const iniciais = estado.escolhas['raca.mutacoes:mutacoes'] || [];
      base = ficha.raca.mutacoes.filter((m) => !iniciais.includes(m.id));
    } else base = D.poderes.filter((x) => !grupo || x.grupo === grupo);
    const lista = base.filter((x) => !termo || D.semAcento((x.nome + ' ' + (x.preRequisito || '') + ' ' + (x.resumo || '')).toLowerCase()).includes(termo))
      .map((x) => ({ x, st: statusPreReq(x, val.id, vg.k), repetido: !x.repetivel && outros.includes(x.id) }))
      .sort((a, b) => a.st.ordem - b.st.ordem || a.x.nome.localeCompare(b.x.nome, 'pt'));
    const attrs = `data-chave="${vg.chave}" ${vg.sub ? `data-sub="${vg.sub}"` : ''}`;
    const abas = vg.fontes.length > 1 ? `<div class="segmentos" role="group" aria-label="Tipo de poder">${vg.fontes.map((f) => `<button data-acao="fonte-poder" data-id="${esc(id)}" data-v="${f}" aria-pressed="${fonte === f}" data-foco="fp-${esc(id)}-${f}">${f === 'classe' ? 'De ' + esc((vg.classe || ficha.classe).nome.toLowerCase()) : FONTES_PODER[f]}</button>`).join('')}</div>` : '';
    const grupos = fonte === 'geral' ? (vg.grupo ? `<span class="fonte-tag">Só ${esc(GRUPOS[vg.grupo].toLowerCase())}</span>` : `<div class="segmentos discretos" role="group" aria-label="Grupo de poder geral">${[['', 'Todos'], ...Object.entries(GRUPOS)].map(([k, n]) => `<button data-acao="grupo-poder" data-id="${esc(id)}" data-v="${k}" aria-pressed="${grupo === k}" data-foco="gp-${esc(id)}-${k}">${n}</button>`).join('')}</div>`) : '';
    return `<div class="picker">
      <div class="filtros">${abas}<div class="busca">${ic('busca')}<input type="search" placeholder="Buscar nome ou pré-requisito" aria-label="Buscar poder" value="${esc(ui.buscaPoder[id] || '')}" data-digitar="busca-poder" data-id="${esc(id)}" data-foco="bp-${esc(id)}"></div>
        <button class="btn peq discreto" data-acao="fechar-vaga" data-foco="fv-${esc(id)}">${atual ? 'Cancelar' : 'Fechar'}</button></div>
      ${grupos ? `<div class="filtros">${grupos}</div>` : ''}
      <div class="lista-itens" data-rolagem="lp-${esc(id)}">${lista.map(({ x, st, repetido }) => `<div class="it ${x.id === val.id && fonte === (val.fonte || vg.fontes[0]) ? 'marcado' : ''} ${st.cls === 'nao' || repetido ? 'bloqueado' : ''}">
        <div class="it-linha"><button class="marcador redondo" data-acao="poder" ${attrs} data-id="${x.id}" ${vg.fontes.length > 1 ? `data-fonte="${fonte}"` : ''} aria-pressed="${x.id === val.id}" ${repetido ? 'disabled' : ''} aria-label="Escolher ${esc(x.nome)}" data-foco="pd-${esc(id)}-${x.id}">${ic('check')}</button>
          <span><span class="titulo">${esc(x.nome)}</span> <span class="meta">${fonte === 'geral' ? (GRUPOS[x.grupo] || '') + ' · ' : ''}${esc(paginaPoder(fonte, x))}${repetido ? ' · já escolhido' : ''}${x.repetivel ? ' · pode repetir' : ''}</span></span>
          <span class="prereq ${st.cls}" title="${esc(st.txt)}">${ic(st.icone)}<span class="oculto">${esc(st.txt)}</span></span></div>
        <details data-id="pd-${esc(id)}-${x.id}"><summary>${x.preRequisito ? `Pré-requisito: ${esc(x.preRequisito)} · ` : x.resumo ? esc(x.resumo) + ' · ' : ''}ler regra</summary><div class="texto-regra">${md(x.texto)}<p class="prereq ${st.cls}">${ic(st.icone)}${esc(st.txt)}</p></div></details></div>`).join('') || '<p class="dica" style="padding:12px 14px">Nenhum poder com esse filtro.</p>'}</div></div>`;
  }

  function controleParametro(p, vg, val) {
    const t = p.parametro.tipo;
    const attrs = `data-chave="${vg.chave}" ${vg.sub ? `data-sub="${vg.sub}"` : ''}`;
    let opcoes = [];
    if (t === 'pericia') opcoes = D.pericias.filter((x) => !(p.parametro.semAtaque && ['luta', 'pontaria'].includes(x.id))).map((x) => [x.id, x.nome]);
    if (t === 'proficiencia') opcoes = Object.entries(R.PROFICIENCIAS);
    if (t === 'arma') opcoes = D.armas.filter((a) => a.proficiencia).slice().sort(porNome).map((a) => [a.id, a.nome]);
    if (t === 'armadura') opcoes = D.armaduras.filter((a) => a.categoria === 'armadura').slice().sort(porNome).map((a) => [a.id, a.nome]);
    if (t === 'magia') opcoes = ficha.magias.map((m) => [m.id, m.nome]);
    if (t === 'totem') opcoes = Object.entries(D.totens).map(([k, x]) => [k, `${x.nome}: ${D.magias[x.magia].nome}`]);
    if (t === 'magiaArcana1') opcoes = Object.values(D.magias).filter((m) => (m.circulo || 1) === 1 && /arcana/.test(m.tipo || '') && (comDB() || m.fonte !== 'DB')).sort(porNome).map((m) => [m.id, m.nome]);
    if (t === 'atributo') {
      // Aumento de Atributo: uma vez por patamar para o mesmo atributo (texto do poder)
      const usados = ficha.vagasNivel.filter((j) => j !== vg.k && R.patamar(j) === R.patamar(vg.k)).map((j) => estado.escolhas[R.chaveVaga(j)]).filter((x) => x && x.id === 'aumento-de-atributo').map((x) => x.param);
      opcoes = R.ATRS.map((a) => [a, R.NOME_ATR[a] + (usados.includes(a) ? ` (já aumentado no patamar ${R.patamar(vg.k)})` : ''), usados.includes(a) && val.param !== a]);
    }
    if (t === 'periciasClasse') {
      const atuais = Array.isArray(val.param) ? val.param : [];
      const ops = (vg.classe || ficha.classe).lista.map((x) => [x, nomePer(x)]).sort((a, b) => a[1].localeCompare(b[1], 'pt'));
      return `<div class="linha-campos" style="max-width:560px;margin-top:10px">${Array.from({ length: p.parametro.quantidade }, (_, i) => `<label class="campo"><span>${i + 1}ª perícia</span><select data-mudar="poder-param" ${attrs} data-idx="${i}" data-foco="pp-${vg.id}-${i}"><option value="">Escolha…</option>${ops.map(([v, n]) => `<option value="${esc(v)}" ${atuais[i] === v ? 'selected' : ''} ${atuais.includes(v) && atuais[i] !== v ? 'disabled' : ''}>${esc(n)}</option>`).join('')}</select></label>`).join('')}</div>`;
    }
    return `<label class="campo" style="max-width:360px;margin-top:10px"><span>${esc(p.parametro.rotulo)}</span><select data-mudar="poder-param" ${attrs} data-foco="pp-${vg.id}"><option value="">Escolha…</option>${opcoes.map(([v, n, bloq]) => `<option value="${esc(v)}" ${val.param === v ? 'selected' : ''} ${bloq ? 'disabled' : ''}>${esc(n)}</option>`).join('')}</select></label>
      ${t === 'magia' && !opcoes.length ? '<p class="dica">Escolha suas magias antes.</p>' : ''}`;
  }

  // ---------- passo: equipamento ----------
  const CATS = [
    ['armas', 'Armas', (c) => c.categoria === 'arma' || c.categoria === 'municao'],
    ['protecao', 'Armaduras e escudos', (c) => c.categoria === 'armadura' || c.categoria === 'escudo'],
    ['aventura', 'Aventura', (c) => c.grupo === 'Equipamento de Aventura'],
    ['ferramentas', 'Ferramentas', (c) => c.grupo === 'Ferramentas'],
    ['vestuario', 'Vestuário', (c) => c.grupo === 'Vestuário'],
    ['esotericos', 'Esotéricos', (c) => c.grupo === 'Esotéricos'],
    ['alquimicos', 'Alquímicos', (c) => /^Alquímicos/.test(c.grupo || '')],
    ['animais', 'Animais e veículos', (c) => c.grupo === 'Animais' || c.grupo === 'Veículos'],
  ];
  function metaItem(c) {
    if (!c) return '';
    if (c.categoria === 'arma') return [c.dano, c.critico !== 'x2' ? c.critico : 'x2', c.tipo, c.alcance && c.alcance !== '—' ? 'alcance ' + c.alcance.toLowerCase() : null].filter(Boolean).join(' · ');
    if (c.categoria === 'armadura' || c.categoria === 'escudo') return `Defesa +${c.defesa} · penalidade ${String(c.penalidade).replace('-', '–')}`;
    return '';
  }
  function selectArma(campo, filtro, valor, rotulo) {
    const armas = D.armas.filter(filtro).slice().sort(porNome);
    const grupo = (nome, f) => { const xs = armas.filter(f); return xs.length ? `<optgroup label="${nome}">${xs.map((a) => `<option value="${a.id}" ${a.id === valor ? 'selected' : ''}>${esc(a.nome)} (${esc(a.dano)})</option>`).join('')}</optgroup>` : ''; };
    const atual = D.catalogo[valor];
    return `<label class="campo" style="max-width:380px"><span>${rotulo}</span><select ${campo} ><option value="">Escolha…</option>${grupo('Corpo a corpo', (a) => a.proposito === 'corpo')}${grupo('Distância', (a) => a.proposito !== 'corpo')}</select>${atual ? `<span class="pag">${esc(metaItem(atual))} · ${dec(atual.espacos)} esp.</span>` : ''}</label>`;
  }
  function controleItemLivre(chaveDado, v, limite, rotulo) {
    v = v || {};
    const doCatalogo = Object.values(D.catalogo).filter((c) => (c.preco || 0) <= limite && c.categoria !== 'municao').sort(porNome);
    return `<div class="campo"><span>${esc(rotulo)}</span>
      <div class="linha-campos"><label class="campo"><span>Do catálogo (até ${dec(limite)} PP)</span><select data-mudar="item-livre" data-alvo="${chaveDado}" data-campo="ref" data-foco="il-r-${chaveDado}"><option value="">Nenhum (descrever à mão)</option>${doCatalogo.map((c) => `<option value="${c.id}" ${v.ref === c.id ? 'selected' : ''}>${esc(c.nome)} (${dec(c.preco)} PP)</option>`).join('')}</select></label>
      <label class="campo"><span>${v.ref ? 'Detalhe (opcional)' : 'Descrição do item'}</span><input type="text" value="${esc(v.texto || '')}" placeholder="${v.ref ? 'ex.: com o brasão da família' : 'ex.: anel de sinete do avô'}" data-mudar="item-livre" data-alvo="${chaveDado}" data-campo="texto" data-foco="il-t-${chaveDado}"></label>
      ${v.ref ? '' : `<label class="campo" style="max-width:120px"><span>Espaços</span><input type="number" min="0" step="0.5" value="${esc(v.espacos == null ? '' : v.espacos)}" data-mudar="item-livre" data-alvo="${chaveDado}" data-campo="espacos" data-foco="il-e-${chaveDado}"></label>`}</div></div>`;
  }
  function passoEquipamento() {
    const c = ficha.classe;
    if (!c) return moldura('equipamento', 'Equipamento', '', vazio('Escolha a classe primeiro', 'Armas e armaduras iniciais dependem das proficiências da classe.', irBtn('classe')));
    const eq = estado.equipamento;
    const prof = ficha.prof;
    const b = [];
    // inicial
    const armaduras = [...D.armadurasIniciais, ...(prof.has('pesada') ? ['brunea'] : [])].map((id) => D.catalogo[id]);
    const santo = ficha.santo;
    b.push(`<h2 class="secao">Equipamento inicial <small>LB p. 95</small></h2>
      <p class="dica">Todo personagem começa com bolsa de lona, saco de dormir e traje de viajante, mais o que vem abaixo.</p>
      ${selectArma('data-mudar="eq-campo" data-campo="armaSimples" data-foco="eq-simples"', (a) => a.proficiencia === 'simples', eq.armaSimples, 'Uma arma simples')}
      ${prof.has('marcial') ? selectArma('data-mudar="eq-campo" data-campo="armaMarcial" data-foco="eq-marcial"', (a) => a.proficiencia === 'marcial', eq.armaMarcial, 'Uma arma marcial (você é proficiente)') : ''}
      ${c.semArmadura ? '<p class="dica">Magos começam sem armadura.</p>' : `<div class="campo"><span>Armadura${prof.has('pesada') ? ' (proficiente em pesadas: pode começar com brunea)' : ''}</span><div class="radio-cartas">${armaduras.map((a) => {
        let motivo = null;
        if (c.armadurasPermitidas && !c.armadurasPermitidas.includes(a.id)) motivo = 'druidas não usam metal';
        if (santo && santo.semArmaduraPesada && a.peso === 'pesada') motivo = 'a norma do santo proíbe';
        return `<button class="radio-carta" data-acao="armadura" data-id="${a.id}" aria-pressed="${eq.armadura === a.id}" ${motivo ? 'disabled' : ''} data-foco="arm-${a.id}"><b>${esc(a.nome)}</b><span>${esc(metaItem(a))} · ${dec(a.espacos)} esp.${motivo ? ` · ${motivo}` : ''}</span></button>`;
      }).join('')}</div></div>`}
      ${prof.has('escudo') && !c.semArmadura ? '<p class="dica">Proficiente com escudos: você também começa com um escudo leve.</p>' : ''}`);
    // dinheiro
    const origem = ficha.origem;
    const itensDinheiro = origem ? origem.itens.map((it, i) => ({ it, i })).filter(({ it }) => it.dinheiro) : [];
    const e2 = ficha.equipamento;
    const n = ficha.nivel;
    const outrasPartes = e2.partesDinheiro.slice(1).filter((x) => !/^Origem /.test(x.de));
    b.push(`<h2 class="secao">Dinheiro${n > 1 ? ' <small>Tabela 3-1, LB p. 96</small>' : ''}</h2>
      ${n > 1 ? `<div class="dinheiro-nivel"><span>Dinheiro inicial do ${n}º nível</span><strong class="num">${pp(e2.partesDinheiro[0].v)}</strong></div>
        ${outrasPartes.map((x) => `<div class="dinheiro-nivel"><span>${esc(x.de)}</span><strong class="num">+${pp(x.v)}</strong></div>`).join('')}
        <p class="dica">Acima do 1º nível, a Tabela 3-1 substitui os 4d6 PP; use o dinheiro para comprar o que o personagem juntou nas aventuras. Itens mágicos não têm preço fixo: dependem do mestre.</p>`
      : `<div class="dinheiro"><label class="campo"><span>Inicial (4d6 PP)</span><input type="number" min="0" value="${eq.dinheiroInicial == null ? '' : esc(eq.dinheiroInicial)}" data-mudar="eq-numero" data-campo="dinheiroInicial" data-foco="din-ini"></label><button class="btn" data-acao="rolar-dinheiro" data-alvo="inicial" data-expr="4d6" data-foco="rolar-din">${ic('dado')}Rolar 4d6</button></div>`}
      ${itensDinheiro.map(({ it, i }) => `<div class="dinheiro" style="margin-top:10px"><label class="campo"><span>Da origem (${it.dinheiro} PP)</span><input type="number" min="0" value="${eq.origem[i] == null ? '' : esc(eq.origem[i])}" data-mudar="origem-item" data-i="${i}" data-num="1" data-foco="din-or-${i}"></label><button class="btn" data-acao="rolar-dinheiro" data-alvo="origem" data-i="${i}" data-expr="${it.dinheiro}" data-foco="rolar-din-${i}">${ic('dado')}Rolar ${it.dinheiro}</button></div>`).join('')}
      <p class="saldo ${e2.dinheiro < 0 ? 'neg' : ''}" style="margin-top:12px">Você tem <strong>${pp(e2.dinheiroBruto)}</strong>${e2.gasto ? `, gastou ${pp(e2.gasto)} e sobram <strong>${pp(e2.dinheiro)}</strong>` : ''}.</p>`);
    // origem
    if (origem && origem.itens.some((it) => !it.dinheiro)) {
      b.push(`<h2 class="secao">Itens da origem <small>${esc(origem.nome)}</small></h2>${origem.itens.map((it, i) => {
        const v = eq.origem[i];
        if (it.ref) return `<p class="regra">• ${esc((it.nome || D.catalogo[it.ref].nome) + (it.qtd > 1 ? ' ×' + it.qtd : ''))}</p>`;
        if (it.arma) return `<p class="regra">• ${esc(it.nome || D.catalogo[it.arma].nome)}</p>`;
        if (it.nome) return `<p class="regra">• ${esc(it.nome)}</p>`;
        if (it.escolha === 'arma') {
          const f = it.filtro || {};
          return selectArma(`data-mudar="origem-item" data-i="${i}" data-foco="oi-${i}"`, (a) => a.proficiencia && (!f.proficiencia || a.proficiencia === f.proficiencia) && (!f.proposito || a.proposito === f.proposito), v, esc(it.rotulo));
        }
        if (it.alternativa) return `<div class="campo"><span>${esc(it.rotulo || 'Escolha um')}</span><div class="radio-cartas">${it.alternativa.map((alt, k) => `<button class="radio-carta" data-acao="origem-alt" data-i="${i}" data-v="${k}" aria-pressed="${v === k}" data-foco="oa-${i}-${k}"><b>${esc(alt.map((x) => D.catalogo[x.ref].nome).join(' + '))}</b><span>${esc(alt.map((x) => metaItem(D.catalogo[x.ref])).filter(Boolean).join(' / '))}</span></button>`).join('')}</div></div>`;
        if (it.livre) return controleItemLivre('origem.' + i, v, it.limitePP, it.rotulo);
        return '';
      }).join('')}`);
    }
    const espolio = ficha.progressao.ordem.includes('nobre');
    if (espolio) b.push(`<h2 class="secao">Espólio <small>nobre, LB p. 51</small></h2>${controleItemLivre('espolio', estado.escolhas['classe:espolio'], 2000, 'Um item de até 2.000 PP')}`);
    // loja
    const termo = D.semAcento(ui.loja.busca.trim().toLowerCase());
    const cat = CATS.find((x) => x[0] === ui.loja.cat) || CATS[0];
    const achados = Object.values(D.catalogo).filter((x) => (termo ? true : cat[2](x)) && (!termo || D.semAcento(x.nome.toLowerCase()).includes(termo))).sort(porNome).slice(0, 80);
    b.push(`<h2 class="secao">Comprar</h2>
      <div class="filtros"><div class="busca">${ic('busca')}<input type="search" placeholder="Buscar em todo o catálogo" aria-label="Buscar item" value="${esc(ui.loja.busca)}" data-digitar="busca-loja" data-foco="busca-loja"></div></div>
      ${termo ? '' : `<div class="chips" style="margin-bottom:10px">${CATS.map(([k, n]) => `<button class="chip" data-acao="loja-cat" data-v="${k}" aria-pressed="${ui.loja.cat === k}" data-foco="cat-${k}">${n}</button>`).join('')}</div>`}
      <div class="lista-itens" style="max-height:420px;overflow:auto" data-rolagem="loja">${achados.map((x) => `<div class="it"><div class="it-linha" style="grid-template-columns:1fr auto auto"><span><span class="titulo">${esc(x.nome)}</span> <span class="meta">${esc([metaItem(x), dec(x.espacos || 0) + ' esp.'].filter(Boolean).join(' · '))}</span></span><span class="num">${pp(x.preco || 0)}</span><button class="btn peq" data-acao="comprar" data-ref="${x.id}" aria-label="Comprar ${esc(x.nome)}" data-foco="comp-${x.id}">${ic('mais')}Comprar</button></div></div>`).join('') || '<p class="dica" style="padding:12px 14px">Nada com esse nome.</p>'}</div>`);
    // mochila
    const detalheCarga = (f) => {
      const extras = (f.limiteCargaDet || []).slice(1).filter((x) => x.v);
      const lim = extras.length ? `Limite: 10 ${extras.map((x) => `${x.v < 0 ? '–' : '+'} ${Math.abs(x.v)} de ${x.de}`).join(' ')}. ` : '';
      return lim + (f.cargaQuarto ? `Itens de ½ espaço contam ¼ (${f.cargaQuarto}, LB p. 90). ` : '');
    };
    const carga = ficha.carga;
    const lim = ficha.limiteCarga;
    b.push(`<h2 class="secao">Mochila</h2>
      <div class="carga"><span>Carga <strong class="num">${dec(carga)}</strong> de ${lim} espaços${ficha.sobrecarregado ? ' · <strong style="color:var(--sangue)">sobrecarregado</strong>' : ''}</span><div class="carga-barra ${ficha.sobrecarregado ? 'sobre' : ''}"><i style="transform:scaleX(${Math.min(1, carga / (lim * 2)).toFixed(3)})"></i></div><span class="pag">${esc(detalheCarga(ficha))}A barra vai até o dobro do limite, o máximo que se carrega (LB p. 97).</span></div>
      <div class="rolavel"><table class="tabela"><thead><tr><th>Item</th><th class="n">Qtd</th><th class="n">Espaços</th><th>De onde</th><th></th></tr></thead><tbody>
      ${e2.itens.map((it) => {
        let acoes = '';
        if (it.usavel) acoes += `<label class="check" style="font-size:14.5px"><input type="checkbox" data-mudar="em-uso" data-chave="${it.chave}" ${it.emUso ? 'checked' : ''}> em uso</label>`;
        const mc = /^compra\.(\d+)$/.exec(it.chave);
        if (mc) acoes += `<span class="passador" style="margin-left:6px"><button data-acao="compra-qtd" data-i="${mc[1]}" data-d="-1" aria-label="Menos" data-foco="cq-${mc[1]}-">${ic('menos')}</button><output class="num">${it.qtd}</output><button data-acao="compra-qtd" data-i="${mc[1]}" data-d="1" aria-label="Mais" data-foco="cq-${mc[1]}+">${ic('mais')}</button></span>`;
        const mx = /^extra\.(\d+)$/.exec(it.chave);
        if (mx) acoes += `<button class="btn peq discreto" data-acao="extra-remover" data-i="${mx[1]}" aria-label="Remover ${esc(it.nome)}">${ic('x')}</button>`;
        return `<tr><td>${esc(it.nome)}${metaItem(it.dados) ? ` <span class="pag">${esc(metaItem(it.dados))}</span>` : ''}</td><td class="n">${it.qtd}</td><td class="n"${it.espacosNota ? ` title="${esc(it.espacosNota)}"` : ''}>${dec(it.espacos)}</td><td class="pag">${esc(it.origem)}</td><td style="white-space:nowrap">${acoes}</td></tr>`;
      }).join('')}</tbody></table></div>
      <div class="extra-linha"><label class="campo"><span>Anotar item à mão</span><input type="text" id="extra-nome" placeholder="ex.: carta da irmã"></label><label class="campo estreito"><span>Espaços</span><input type="number" id="extra-esp" min="0" step="0.5" value="0"></label><button class="btn" data-acao="extra-add">${ic('mais')}Anotar</button></div>`);
    b.push(blocoPossuidos());
    return moldura('equipamento', 'Equipamento', 'Itens iniciais, os da origem, o dinheiro e as compras. No fim, os itens que o personagem já tem: mágicos, superiores, vestuário e esotéricos. O que eles dão entra direto na ficha.', b.join(''));
  }

  // ---------- itens que o personagem já tem (LB p. 122–125 e 277–287) ----------
  const CATS_POSS = [
    ['magicos', 'Itens mágicos', null],
    ['armas', 'Armas', (c) => c.categoria === 'arma'],
    ['armaduras', 'Armaduras e escudos', (c) => c.categoria === 'armadura' || c.categoria === 'escudo'],
    ['vestuario', 'Vestuário', (c) => c.grupo === 'Vestuário'],
    ['esotericos', 'Esotéricos', (c) => c.grupo === 'Esotéricos'],
    ['ferramentas', 'Ferramentas', (c) => c.grupo === 'Ferramentas'],
  ];
  const TIPO_MAGICO = { arma: 'Arma', armadura: 'Armadura', acessorio: 'Acessório' };
  const PODER_MAGICO = { P: 'menor', M: 'médio', G: 'maior' };
  const CRIATURAS = [['animal', 'Animal'], ['humanoide', 'Humanoide'], ['monstro', 'Monstro'], ['morto-vivo', 'Morto-vivo']];
  const MORTIFICE_DE = { arma: 'ceifadora', armadura: 'mortalha', esoterico: 'necromagico' };
  const USO_ROTULO = { vestido: 'vestido', empunhado: 'empunhado', armadura: 'em uso', outro: 'em uso' };
  const ROTULO_CAT = { arma: 'Arma', armadura: 'Armadura', escudo: 'Escudo', esoterico: 'Esotérico', ferramenta: 'Ferramenta', vestuario: 'Vestuário' };

  function blocoPossuidos() {
    const itens = ficha.equipamento.itens.filter((i) => i.possuido);
    const termo = D.semAcento(ui.poss.busca.trim().toLowerCase());
    const casa = (nome) => !termo || D.semAcento(nome.toLowerCase()).includes(termo);
    const cat = CATS_POSS.find((x) => x[0] === ui.poss.cat) || CATS_POSS[0];
    const linhaAdd = (attrs, nome, meta, rotulo) => `<div class="it"><div class="it-linha" style="grid-template-columns:1fr auto"><span><span class="titulo">${esc(nome)}</span> <span class="meta">${esc(meta)}</span></span><button class="btn peq" ${attrs} aria-label="Adicionar ${esc(nome)}">${ic('mais')}${rotulo || 'Adicionar'}</button></div></div>`;
    const magicos = (termo || cat[0] === 'magicos') ? D.itensMagicos.filter((m) => casa(m.nome)).sort(porNome).map((m) => linhaAdd(`data-acao="poss-add" data-magico="${m.id}" data-foco="pa-m-${m.id}"`, m.nome, `${TIPO_MAGICO[m.tipo] || 'Item'} ${PODER_MAGICO[m.poder] || ''} · LB p. ${m.pagina}`)) : [];
    const doCatalogo = Object.values(D.catalogo).filter((c) => (termo ? CATS_POSS.some((k) => k[2] && k[2](c)) : cat[2] && cat[2](c)) && casa(c.nome)).sort(porNome)
      .map((c) => linhaAdd(`data-acao="poss-add" data-ref="${c.id}" data-foco="pa-c-${c.id}"`, c.nome, [metaItem(c), D.efeitosItens[c.id] && (D.efeitosItens[c.id].efeitos || D.efeitosItens[c.id].eso) ? 'tem efeito na ficha' : ''].filter(Boolean).join(' · ')));
    const achados = [...magicos, ...doCatalogo].slice(0, 120);
    return `<h2 class="secao" id="possuidos">Itens que o personagem já tem <small>LB p. 122 e 277</small></h2>
      <p class="dica">Para o que ele ganhou em aventuras, herdou ou tirou de um tesouro: itens mágicos, itens superiores (com melhorias), de Arcanium ou de mortífice, vestuário, esotéricos e ferramentas. Não saem do dinheiro, a menos que você marque. Atributos, perícias, Defesa, PV, PM, CD de magia e ataques já mudam na ficha; bônus de itens na mesma característica não se somam, vale o maior (LB p. 277), e só ${ficha.limiteVestidos} itens vestidos dão benefício (LB p. 97).</p>
      ${itens.length ? itens.map(cartaoPossuido).join('') : ''}
      <div class="filtros"><div class="busca">${ic('busca')}<input type="search" placeholder="Buscar item mágico ou do catálogo" aria-label="Buscar item que o personagem já tem" value="${esc(ui.poss.busca)}" data-digitar="busca-poss" data-foco="busca-poss"></div></div>
      ${termo ? '' : `<div class="chips" style="margin-bottom:10px">${CATS_POSS.map(([k, n]) => `<button class="chip" data-acao="poss-cat" data-v="${k}" aria-pressed="${cat[0] === k}" data-foco="pc-${k}">${n}</button>`).join('')}</div>`}
      <div class="lista-itens" style="max-height:420px;overflow:auto" data-rolagem="possuidos">${achados.join('') || '<p class="dica" style="padding:12px 14px">Nada com esse nome.</p>'}</div>`;
  }

  /** Cartão de um item que o personagem já tinha: efeitos na ficha, melhorias, mortífice, Arcanium. */
  function cartaoPossuido(it) {
    const i = it.indice;
    const p = estado.equipamento.possuidos[i];
    const mag = it.magico;
    const rel = it.relatorio || { aplicados: [], ignorados: [] };
    const base = it.ref ? D.catalogo[it.ref] : null;
    const tipo = mag ? `${TIPO_MAGICO[mag.tipo] || 'Item'} mágico ${PODER_MAGICO[mag.poder] || ''}`.trim() : ROTULO_CAT[it.catMelhoria] || 'Item';
    const meta = [tipo, mag && base ? base.nome.toLowerCase() : null, it.valorTexto && it.valorTexto.replace(/^item \S+: /, ''), mag ? `LB p. ${mag.pagina}` : null].filter(Boolean).join(' · ');
    const uso = it.usavel ? `<label class="check"><input type="checkbox" data-mudar="poss-uso" data-i="${i}" ${it.emUso ? 'checked' : ''} data-foco="pu-${i}"> ${USO_ROTULO[it.uso] || 'em uso'}</label>` : '';
    const linhas = [];
    if (it.foraDoLimite) linhas.push(`<p class="poss-linha alerta">${ic('alerta')}Passa do limite de ${ficha.limiteVestidos} itens vestidos: não dá benefício enquanto estiver vestido.</p>`);
    if (rel.aplicados.length) linhas.push(`<p class="poss-linha ok">${ic('check')}<span><b>Na ficha:</b> ${esc(rel.aplicados.join('; '))}</span></p>`);
    if (rel.ignorados.length) linhas.push(`<p class="poss-linha">${ic('info')}<span>${esc(rel.ignorados.join('; '))}</span></p>`);
    const notas = [...(it.notas || []), ...((it.mods && it.mods.notas) || [])];
    if (it.categoria === 'arma' && it.mods && (it.mods.ataque || it.mods.dano)) linhas.push(`<p class="poss-linha ok">${ic('check')}<span><b>No ataque:</b> ${esc([it.mods.ataque ? `${sinal(it.mods.ataque)} no teste` : '', it.mods.dano ? `${sinal(it.mods.dano)} no dano` : '', it.mods.margem ? `margem ${sinal(it.mods.margem)}` : '', it.mods.mult ? `multiplicador ${sinal(it.mods.mult)}` : ''].filter(Boolean).join(', '))}</span></p>`);
    if ((it.categoria === 'armadura' || it.categoria === 'escudo') && it.dados) linhas.push(`<p class="poss-linha ok">${ic('check')}<span><b>${it.categoria === 'escudo' ? 'Escudo' : 'Armadura'}${it.dados.peso && it.categoria === 'armadura' ? ' ' + it.dados.peso : ''}:</b> Defesa +${it.dados.defesa}, penalidade ${String(it.dados.penalidade).replace('-', '–')}${it.dados.delicada ? ', 1 de Des na Defesa' : ''}${it.emUso ? '' : ' (marque “em uso” para valer)'}</span></p>`);
    const esoCj = (ficha.conjuracoes || []).filter((c) => c.esoterico && c.esoterico.chave === it.chave);
    if (esoCj.length) linhas.push(`<p class="poss-linha ok">${ic('check')}<span><b>Magias:</b> ${esc(esoCj.map((c) => `${c.classe.nome.toLowerCase()}: ${[c.esoterico.cd ? `CD ${sinal(c.esoterico.cd)}` : '', c.esoterico.limite ? `limite de PM ${sinal(c.esoterico.limite)}` : ''].filter(Boolean).join(', ')}`).join('; '))}</span></p>`);
    else if (it.eso && it.emUso && ficha.conjuracoes.length) linhas.push(`<p class="poss-linha">${ic('info')}<span>Não melhora suas magias${ficha.conjuracoes.some((c) => c.esoterico) ? ': outro esotérico já dá mais, e uma magia recebe só um por vez (LB p. 116)' : ' (é de outro tipo de magia)'}.</span></p>`);
    if (notas.length) linhas.push(`<p class="poss-linha">${ic('info')}<span><b>Também:</b> ${esc(notas.join('; '))}</span></p>`);
    // melhorias, mortífice e Arcanium (só itens mundanos)
    let editar = '';
    if (!mag && it.catMelhoria) {
      const ops = R.melhoriasDoItem(p);
      const morteId = MORTIFICE_DE[it.catMelhoria];
      const morte = morteId ? D.melhoriasPorId[morteId] : null;
      const qtd = (p.melhorias || []).length + (p.mortifice ? 1 : 0);
      editar += `<div class="campo"><span>Melhorias <small class="pag">${qtd} de 4 · Tabela 3-8, LB p. 123</small></span><div class="radio-cartas melhorias">${ops.map((m) => `<button class="radio-carta" data-acao="poss-melhoria" data-i="${i}" data-m="${m.id}" aria-pressed="${m.on}" ${m.motivo ? 'disabled' : ''} data-foco="pm-${i}-${m.id}"><b>${esc(m.nome.replace(/\s*\(.*\)$/, ''))}</b><span>${esc(m.motivo ? m.motivo : m.resumo)}</span></button>`).join('')}</div></div>`;
      const linhaExtra = [];
      if (morte) {
        const cheio = !p.mortifice && qtd >= 4;
        const c = p.mortifice ? morte.criaturas[p.mortifice] : null;
        linhaExtra.push(`<label class="campo"><span>Melhoria de mortífice: ${esc(morte.nome.toLowerCase())} <small class="pag">LB p. ${morte.pagina}, +9.000 PP</small></span><select data-mudar="poss-mortifice" data-i="${i}" ${cheio ? 'disabled' : ''} data-foco="pmo-${i}"><option value="">Nenhuma</option>${CRIATURAS.map(([k, n]) => `<option value="${k}" ${p.mortifice === k ? 'selected' : ''}>${n}: ${esc(morte.criaturas[k].resumo)}</option>`).join('')}</select>${c ? `<span class="pag">${esc(c.resumo)}</span>` : cheio ? '<span class="pag">já tem 4 melhorias</span>' : ''}</label>`);
      }
      if (['arma', 'armadura', 'escudo', 'esoterico'].includes(it.catMelhoria)) {
        const bonus = it.catMelhoria === 'arma' ? '+2 no ataque e no dano' : it.catMelhoria === 'esoterico' ? '+1 na CD das magias' : '+2 na Defesa';
        linhaExtra.push(`<div class="campo"><span>Arcanium <small class="pag">LB p. 125</small></span><label class="check"><input type="checkbox" data-mudar="poss-arcanium" data-i="${i}" ${p.arcanium ? 'checked' : ''} data-foco="par-${i}"> feito de Arcanium (${bonus} e uma magia contida)</label>
          ${p.arcanium ? `<select data-mudar="poss-arc-magia" data-i="${i}" aria-label="Magia contida no item de Arcanium" data-foco="pam-${i}"><option value="">Escolha a magia contida…</option>${[1, 2, 3, 4, 5].map((k) => `<optgroup label="${k}º círculo">${Object.values(D.magias).filter((m) => (m.circulo || 1) === k).sort(porNome).map((m) => `<option value="${m.id}" ${p.arcanium.magia === m.id ? 'selected' : ''}>${esc(m.nome)}</option>`).join('')}</optgroup>`).join('')}</select>` : ''}</div>`);
      }
      if (it.parametro) linhaExtra.push(`<label class="campo"><span>${esc(it.parametro.rotulo)}</span><select data-mudar="poss-param" data-i="${i}" data-foco="ppa-${i}"><option value="">Escolha…</option>${it.parametro.opcoes.map((o) => `<option value="${o}" ${p.param === o ? 'selected' : ''}>${esc(nomePer(o))}</option>`).join('')}</select></label>`);
      if (linhaExtra.length) editar += `<div class="linha-campos">${linhaExtra.join('')}</div>`;
      if (it.valor) editar += `<label class="check"><input type="checkbox" data-mudar="poss-pagar" data-i="${i}" ${p.pagar ? 'checked' : ''} data-foco="ppg-${i}"> Descontar ${pp(it.valor)} do dinheiro (comprado agora)</label>`;
    }
    const texto = mag ? mag.texto : base ? base.texto : '';
    const textoMelhorias = (it.melhorias || []).map((id) => D.melhoriasPorId[id]).filter(Boolean);
    return `<article class="slot poss" id="poss-${i}">
      <div class="slot-cab"><h3>${esc(it.nome)}</h3><div class="poss-acoes">${uso}<button class="btn peq discreto" data-acao="poss-remover" data-i="${i}" aria-label="Remover ${esc(it.nome)}" data-foco="pr-${i}">${ic('x')}Remover</button></div></div>
      <p class="pag poss-meta">${esc(meta)}</p>
      ${linhas.join('')}
      ${editar}
      ${texto || textoMelhorias.length ? `<details class="poss-regra"><summary>ler regra</summary><div class="texto-regra">${texto ? md(texto) : ''}${textoMelhorias.map((m) => `<p><b>${esc(m.nome)}.</b> ${md(m.texto)}</p>`).join('')}${p.arcanium && D.textoArcanium ? `<p><b>Arcanium.</b> ${md(D.textoArcanium.texto.split('\n\n')[1] || '')}</p>` : ''}</div></details>` : ''}
    </article>`;
  }

  // ---------- passo: magias ----------
  function passoMagias() {
    if (!ficha.classe) return moldura('magias', 'Magias', '', vazio('Escolha a classe primeiro', 'Bardos, clérigos, druidas e magos lançam magias.', irBtn('classe')));
    const concedidas = ficha.magias.filter((m) => m.concedida);
    const blocoConcedidas = concedidas.length ? `<h2 class="secao">Magias concedidas</h2><div class="lista-itens">${concedidas.map((m) => `<div class="it"><div class="it-linha" style="grid-template-columns:1fr auto"><span><span class="titulo">${esc(m.nome)}</span> <span class="meta">de ${esc(m.de)} · ${R.ABREV[m.atributo]}</span></span><span class="num">${m.custo} PM · CD ${m.cd}</span></div>${(m.ajustes || []).length ? `<p class="pag ajustes-magia">${esc(m.ajustes.join('; '))}</p>` : ''}<details data-id="mc-${m.id}"><summary style="padding-left:14px">ler magia</summary><div class="texto-regra" style="padding-left:14px">${textoMagia(m.magia)}</div></details></div>`).join('')}</div>` : '';
    const conjs = ficha.conjuracoes;
    if (!conjs.length) return moldura('magias', 'Magias', '', vazio(ficha.multiclasse ? 'Suas classes não lançam magias' : 'Sua classe não lança magias', 'Algumas raças e origens concedem magias (cambionte, aberrante com Magia Bizarra, Receptáculo); elas aparecem aqui.') + blocoConcedidas);
    // multiclasse com duas classes que lançam magias: uma aba por classe, cada uma com sua lista
    const cj = conjs.find((x) => x.classe.id === ui.magiaClasse) || conjs[0];
    const c = cj.classe;
    const abasClasse = conjs.length > 1 ? `<div class="segmentos abas-classe" role="tablist" aria-label="Classe que aprende">${conjs.map((x) => `<button role="tab" data-acao="magia-classe" data-v="${x.classe.id}" aria-pressed="${x === cj}" aria-selected="${x === cj}" data-foco="mcl-${x.classe.id}">${esc(x.classe.nome)} <small>${x.escolhidas.length}/${x.qtd}</small></button>`).join('')}</div>` : '';
    const lista = cj.lista;
    if (!lista) return moldura('magias', 'Magias', '', abasClasse + vazio(c.id === 'clerigo' ? 'Escolha o santo primeiro' : 'Escolha a tradição primeiro', c.id === 'clerigo' ? 'A lista de magias do clérigo é a do santo.' : 'A lista de magias do mago é a da tradição.', irBtn('classe')) + blocoConcedidas);
    const n = ficha.nivel;
    const qtd = cj.qtd;
    const max = cj.circuloMax;
    const sel = cj.escolhidas;
    const atr = cj.atr;
    const elemento = c.id === 'mago' && ficha.tradicao && ficha.tradicao.id === 'elemental' ? estado.escolhas['tradicao:elemento'] : null;
    const permitidasFora = cj.foraPermitidas;
    const fora = sel.filter((id) => !lista.ids.includes(id));
    const circ = (m) => m.circulo || 1;
    const ativo = ui.circulo === 'fora' && permitidasFora ? 'fora' : Math.min(Math.max(1, Number(ui.circulo) || 1), max);
    const tipoRe = new RegExp(c.magias.tipo);
    const magias = (ativo === 'fora'
      ? Object.values(D.magias).filter((m) => !lista.ids.includes(m.id) && circ(m) <= max && tipoRe.test(m.tipo || '') && (comDB() || m.fonte !== 'DB'))
      : (lista.porCirculo[ativo] || []).map((id) => D.magias[id])).sort((a, b) => circ(a) - circ(b) || porNome(a, b));
    const nomeLista = lista.nome.startsWith('Tradição') ? 'da ' + lista.nome : lista.nome === c.nome ? 'de ' + c.nome.toLowerCase() : 'de ' + lista.nome;
    const custos = Array.from({ length: max }, (_, i) => `${i + 1}º ${R.CUSTO_CIRCULO[i + 1]} PM`).join(', ');
    const naAba = (k) => sel.filter((id) => (k === 'fora' ? fora.includes(id) : lista.ids.includes(id) && circ(D.magias[id]) === k)).length;
    const abas = max > 1 || permitidasFora ? `<div class="segmentos abas-circulo" role="tablist" aria-label="Círculos">${Array.from({ length: max }, (_, i) => i + 1).map((k) => `<button role="tab" data-acao="circulo" data-v="${k}" aria-pressed="${ativo === k}" aria-selected="${ativo === k}" data-foco="ci-${k}">${k}º círculo${naAba(k) ? ` <small>${naAba(k)}</small>` : ''}</button>`).join('')}${permitidasFora ? `<button role="tab" data-acao="circulo" data-v="fora" aria-pressed="${ativo === 'fora'}" aria-selected="${ativo === 'fora'}" data-foco="ci-fora">Outras listas <small>${fora.length}/${permitidasFora}</small></button>` : ''}</div>` : '';
    const doC = `data-classe="${c.id}"`;
    // custo com reduções (Santa Crysnia, Força da Natureza, Foco em Magia…) e CD própria (Santo Otto)
    const custoCd = (m) => {
      const aj = ficha.ajusteDaMagia(m, atr);
      const base = R.CUSTO_CIRCULO[circ(m)];
      return `${aj.custo < base ? `${aj.custo} PM em vez de ${base}` : `${base} PM`}${aj.cd ? ` · CD ${cj.cd + aj.cd} (Vontade ${sinal(aj.cd)})` : ''} · `;
    };
    const escolhidas = sel.length ? `<div class="chips escolhidas">${sel.map((id) => { const m = D.magias[id]; return `<button class="chip" data-acao="magia" data-id="${id}" ${doC} aria-pressed="true" title="Tirar ${esc(m.nome)}" data-foco="me-${c.id}-${id}">${ic('check')}${esc(m.nome)} <small>${circ(m)}º</small></button>`; }).join('')}</div>` : '';
    const e = cj.esoterico;
    const extras = (det) => det.map((x) => `, ${sinal(x.v)} de ${esc(x.de)}`).join('');
    const otto = ficha.cdVontade && ficha.cdVontade.a !== atr ? ficha.atributos[ficha.cdVontade.a] : null;
    const eso = {
      cd: extras(cj.cdDet.slice(1)), lim: extras(cj.limiteDet),
      frase: (e ? ` Esotérico em uso: ${esc(e.nome)} (LB p. 116).` : '') + (otto !== null ? ` Magias com resistência de Vontade: CD ${cj.cd + otto} (${sinal(otto)} de ${R.ABREV[ficha.cdVontade.a]}, ${esc(ficha.cdVontade.fonte.nome)}, LB p. 44).` : ''),
    };
    const intro = ficha.multiclasse
      ? `Com ${cj.nivel} níve${cj.nivel > 1 ? 'is' : 'l'} de ${esc(c.nome.toLowerCase())} você conhece ${qtd} magias da lista ${esc(nomeLista)} e lança até o ${max}º círculo (${custos}). CD ${cj.cd} (10 + metade do nível de personagem + ${R.ABREV[atr]}${eso.cd}); no máximo ${cj.limitePM} PM por magia, o seu nível de ${esc(c.nome.toLowerCase())}${eso.lim} (LB p. 181).${eso.frase}`
      : `No ${n}º nível você conhece ${qtd} magias da lista ${esc(nomeLista)} e lança até o ${max}º círculo (${custos}). CD ${cj.cd} (10 + metade do nível + ${R.ABREV[atr]}${eso.cd}); no máximo ${cj.limitePM} PM por magia${cj.limiteDet.length ? ` (nível ${n}${eso.lim})` : ''}.${eso.frase}`;
    return moldura('magias', 'Magias', intro,
      `${abasClasse}
      ${c.id === 'mago' && ficha.tradicao && ficha.tradicao.id === 'elemental' && !elemento ? `<div class="nota pendente">${ic('info')}<div>Escolha o tipo de dano da Tradição Elemental no passo Classe: você não aprende magias de dano dos outros tipos (LB p. 55). ${irBtn('classe')}</div></div>` : ''}
      <h2 class="secao">Suas magias${conjs.length > 1 ? ' de ' + esc(c.nome.toLowerCase()) : ''} ${contador(sel.length, qtd)}</h2>
      ${escolhidas || '<p class="dica">Nenhuma ainda. Marque na lista abaixo; dá para misturar círculos.</p>'}
      ${fora.length > permitidasFora ? `<div class="nota alerta">${ic('alerta')}<div>Fora da lista ${esc(nomeLista)}: ${esc(fora.map((id) => D.magias[id].nome).join(', '))}. <button class="btn peq" data-acao="magias-limpar-fora" ${doC}>Desmarcar</button></div></div>` : ''}
      ${permitidasFora ? `<p class="dica">Um poder seu deixa aprender ${permitidasFora} magia${permitidasFora > 1 ? 's' : ''} de outras listas: use a aba “Outras listas”.</p>` : ''}
      ${abas}
      <div class="lista-itens" data-rolagem="lista-magias-${c.id}">${magias.map((m) => {
        const on = sel.includes(m.id);
        let motivo = null;
        if (elemento) { const te = R.tiposElementais(m); const outros = te.tipos.filter((t) => t !== elemento); if (outros.length && !te.escolhaLivre) motivo = 'causa dano de ' + outros.join(' e '); }
        const outra = !on && conjs.find((x) => x !== cj && x.escolhidas.includes(m.id));
        if (outra) motivo = 'já aprendida como ' + outra.classe.nome.toLowerCase();
        const cheio = !on && (sel.length >= qtd || (ativo === 'fora' && fora.length >= permitidasFora));
        return `<div class="it ${on ? 'marcado' : ''} ${motivo ? 'bloqueado' : ''}"><div class="it-linha"><button class="marcador" data-acao="magia" data-id="${m.id}" ${doC} aria-pressed="${on}" ${(cheio || motivo) && !on ? 'disabled' : ''} aria-label="${esc(m.nome)}" data-foco="mg-${c.id}-${m.id}">${ic('check')}</button>
          <span><span class="titulo">${esc(m.nome)}</span> ${fonteTag(m.fonte)} <span class="meta">${ativo === 'fora' ? circ(m) + 'º círculo · ' : ''}${custoCd(m)}${esc(resumoMagia(m))}</span></span>${motivo ? `<span class="prereq nao">${esc(motivo)}</span>` : '<span></span>'}</div>
          <details data-id="mg-${m.id}"><summary>ler magia</summary><div class="texto-regra">${textoMagia(m)}</div></details></div>`;
      }).join('') || '<p class="dica" style="padding:12px 14px">Nenhuma magia aqui.</p>'}</div>${blocoConcedidas}`);
  }

  // ---------- passo: toques finais ----------
  const NOMES = {
    humano: 'Artus, Blanche, Cenrik, Charlisa, Clem, Cori, Cynenn, Denissa, Dennet, Desmond, Dirk, Dunstan, Edith, Edwin, Evon, Fran, Godric, Hild, Jenna, Jesper, Kliara, Kanvisdalkin, Klaude, Kloe, Laine, Lash, Leostan, Lori, Lucee, Lucian, Lutec, Luther, Madilyn, Malree, Mariet, Mildred, Misha, Nico, Odessa, Osbert, Oswin, Reiner, Ric, Sig, Trisha, Ulric, Vitus, Vonne, Wynnstan, Zoe',
    anao: 'Atha, Beldur, Beredelor, Beremor, Branmir, Boral, Dairam, Demar, Falinda, Garinar, Garvaris, Geragar, Ghim, Goridrin, Gossin, Hulin, Hulthur, Janaca, Javan, Jerrin, Kalahan, Karav, Katan, Kenna, Krothogrihm, Mara, Melinda, Renthur, Rulen, Temugor, Tordar, Vargar, Veron, Voltag',
    elfo: 'Algarion, Bastor, Beremes, Delenesse, Delior, Derfel, Dregor, Eldril, Elhael, Eluchanar, Filvendor, Haustur, Kymil, Lestane, Mormerile, Neithor, Neraka, Gabrelene, Olera, Olica, Rathian, Riros, Rothruin, Sabrelini, Selesse, Sogor, Solchion, Sunniva, Tarathiel, Telendil',
    gigante: 'Badda, Bertina, Burga, Chazz, Ebba, Fina, Gabo, Garr, Gena, Gisse, Ilserr, Joli, Jule, Jutta, Jurgen, Leah, Keefer, Klorr, Kolos, Lotte, Manon, Nolde, Noli, Oto, Udo, Ren, Uwwe, Volkerr, Vern, Vi, Wassa, Wulf',
    hobgoblin: 'Arm-Koss, Ekk-Mauril, Fleu-Rett, Gas-Thann, Gis-Riss, Jul-Tarr, Kond-Ratt, Lors-Tonn, Lou-Farr, Mad-Lenn, Nov-Bert, Reg-Octav, Shelli-Brass, Sim-Tran, Sir-Zadd, Vel-Tenan',
    apelidos: 'Asco, Cabeça, Casto, Dentinho, Fortão, Manchado, Sinistro, Tenebrosa, Zoio',
  };
  const listaNomes = (k) => NOMES[k].split(', ');
  function sugerirNome() {
    const r = estado.raca;
    const sorteia = (xs) => xs[Math.floor(Math.random() * xs.length)];
    if (r === 'meio-elfo') return Math.random() < 0.5 ? sorteia(listaNomes('humano')) + ' ' + sorteia(listaNomes('elfo')) : sorteia(listaNomes(Math.random() < 0.5 ? 'humano' : 'elfo'));
    if (r === 'aberrante') return Math.random() < 0.5 ? sorteia(listaNomes('apelidos')) : sorteia(listaNomes('humano'));
    return sorteia(listaNomes(NOMES[r] ? r : 'humano'));
  }
  // ---------- passo: ataques ----------
  function passoAtaques() {
    const f = ficha;
    if (!f.classe) return moldura('ataques', 'Ataques', '', vazio('Escolha a classe primeiro', 'O teste de ataque depende de Luta e Pontaria.', irBtn('classe')));
    const manuais = estado.ataquesManuais || [];
    const naFicha = new Set(f.ataquesNaFicha.map((l) => l.chave));
    const cheio = naFicha.size >= f.linhasAtaquePDF;
    const marcarFicha = (l) => {
      const on = naFicha.has(l.chave);
      return `<button class="chip peq-chip" data-acao="ataque-ficha" data-chave="${esc(l.chave)}" aria-pressed="${on}" ${!on && cheio ? 'disabled title="A ficha só tem 4 linhas de ataque"' : ''} data-foco="af-${esc(l.chave)}">${on ? ic('check') : ''}Na ficha</button>`;
    };
    const subTexto = (l) => [...(l.quando || []), ...(l.notas || [])].filter(Boolean);
    const linha = (l, nome, cls) => `<tr class="${cls || ''}"><td>${nome}${subTexto(l).length ? `<div class="pag">${esc(subTexto(l).join(' · '))}</div>` : ''}</td><td class="n total">${esc(l.testeTexto)}</td><td>${esc(l.dano)}</td><td>${esc(l.critico)}</td><td class="custo">${esc(l.custo || '')}</td><td class="n">${marcarFicha(l)}</td></tr>`;
    const cab = '<thead><tr><th>Ataque</th><th class="n">Teste</th><th>Dano</th><th>Crítico</th><th>Custo</th><th class="n"></th></tr></thead>';
    const b = [];
    b.push(`<p class="dica">Cada arma traz as formas de ataque que o personagem tem (poderes, habilidades e magias que mudam ataque ou dano), com a conta pronta. A ficha oficial tem ${f.linhasAtaquePDF} linhas de ataque: marque quais vão nela. Todas vão para o anexo do PDF.</p>`);
    if (Array.isArray(estado.ataquesNaFicha)) b.push(`<p style="margin:-4px 0 8px"><button class="btn peq discreto" data-acao="ataque-ficha-auto" data-foco="af-auto">Voltar à escolha automática</button></p>`);
    if (!f.ataques.length) b.push(`<div class="nota info">${ic('info')}<div>Nenhuma arma ainda. ${irBtn('equipamento')}</div></div>`);
    f.ataques.forEach((at) => {
      b.push(`<article class="slot atq"><div class="slot-cab"><h3>${esc(at.nome)}</h3><span class="pag">${esc([at.alcance && at.alcance !== '—' ? 'alcance ' + at.alcance.toLowerCase() : 'corpo a corpo', at.tipo].filter(Boolean).join(' · '))}</span></div>
        <div class="rolavel"><table class="tabela atq-tabela">${cab}<tbody>
          ${linha(at, '<b>Ataque normal</b>')}
          ${at.formas.map((v) => linha(v, `<span class="atq-forma">${esc(v.nome)}</span> ${pag(v.livro, v.pagina)}`, 'variacao')).join('')}
        </tbody></table></div>
        ${at.formas.length ? '' : '<p class="pag" style="margin-top:6px">Nenhum poder, habilidade ou magia do personagem muda este ataque.</p>'}</article>`);
    });
    if (f.acoesExtras.length) b.push(`<div class="nota info">${ic('info')}<div>${f.acoesExtras.map((x) => `<strong>${esc(x.nome)}:</strong> ${esc(x.texto)}.`).join('<br>')}</div></div>`);

    // ataques montados e escritos à mão
    b.push(`<h2 class="secao">Ataques montados</h2><p class="dica">Combine formas num ataque só (por exemplo, Arma Mágica + Ataque Poderoso + Ataque Furtivo), some ajustes do mestre ou escreva um ataque que o app não conhece. Bônus de duas magias não se somam: vale o maior (LB p. 183).</p>`);
    manuais.forEach((m, i) => {
      const r = f.ataquesManuais[i] || {};
      const campo = (k, rotulo, val, ph, tipo = 'text') => `<label class="campo"><span>${rotulo}</span><input type="${tipo}" value="${esc(val == null ? '' : val)}" placeholder="${esc(ph || '')}" data-mudar="atq-campo" data-i="${i}" data-campo="${k}" data-foco="atq-${i}-${k}"></label>`;
      const modo = `<div class="chips">${[['arma', 'Com uma arma'], ['livre', 'Escrito à mão']].map(([v, n]) => `<button class="chip" data-acao="atq-modo" data-i="${i}" data-v="${v}" aria-pressed="${(m.modo || 'arma') === v}" data-foco="atq-${i}-modo-${v}">${(m.modo || 'arma') === v ? ic('check') : ''}${n}</button>`).join('')}</div>`;
      let editar;
      if (m.modo === 'livre') {
        const l = m.livre || {};
        editar = `<div class="linha-campos">${campo('livre.teste', 'Teste de ataque', l.teste, '+8')}${campo('livre.dano', 'Dano', l.dano, '1d8+4')}${campo('livre.critico', 'Crítico', l.critico, '19/x2')}</div>
          <div class="linha-campos">${campo('livre.alcance', 'Alcance', l.alcance, 'curto, médio…')}${campo('livre.tipo', 'Tipo de dano', l.tipo, 'corte, fogo…')}${campo('pm', 'Custo em PM', m.pm, '0', 'number')}</div>`;
      } else {
        const chaveArma = r.armaChave || m.arma || (f.ataques[0] || {}).chave;
        const formas = f.formasParaMontar(chaveArma);
        const sel = new Set(r.formas || []);
        const grupoUsado = new Set(formas.filter((x) => sel.has(x.id) && x.grupo).map((x) => x.grupo));
        const chipForma = (x) => {
          const on = sel.has(x.id);
          const bloq = !on && x.grupo && grupoUsado.has(x.grupo);
          return `<button class="chip" data-acao="atq-forma" data-i="${i}" data-v="${esc(x.id)}" aria-pressed="${on}" ${bloq ? 'disabled title="Outra versão desta forma já está marcada"' : ''} title="${esc(x.quando)}" data-foco="atq-${i}-f-${esc(x.id)}">${on ? ic('check') : ''}${esc(x.nome)}</button>`;
        };
        const doPersonagem = formas.filter((x) => !x.situacao);
        const situacoes = formas.filter((x) => x.situacao);
        editar = `<label class="campo" style="max-width:360px"><span>Arma</span><select data-mudar="atq-campo" data-i="${i}" data-campo="arma" data-foco="atq-${i}-arma">${f.ataques.map((a) => `<option value="${esc(a.chave)}" ${a.chave === chaveArma ? 'selected' : ''}>${esc(a.nome)}</option>`).join('')}</select></label>
          ${doPersonagem.length ? `<div class="campo"><span>Formas do personagem</span><div class="chips">${doPersonagem.map(chipForma).join('')}</div></div>` : ''}
          <div class="campo"><span>Situações</span><div class="chips">${situacoes.map(chipForma).join('')}</div></div>
          <div class="linha-campos">${campo('ataque', 'Ajuste no teste', m.ataque, '0', 'number')}${campo('dano', 'Dano extra', m.dano, '+1d6 ou +2')}${campo('margem', 'Margem de ameaça extra', m.margem, '0', 'number')}${campo('pm', 'PM a mais', m.pm, '0', 'number')}</div>`;
      }
      const resultado = r.erro ? `<div class="nota alerta">${ic('alerta')}<div>${esc(r.notas.join(' '))}</div></div>`
        : `<div class="atq-resultado"><span class="total">${esc(r.testeTexto || '—')}</span><span>${esc(r.dano || '—')}</span><span>${esc(r.critico || '—')}</span>${r.custo ? `<span class="pag">${esc(r.custo)}</span>` : ''}${r.chave ? marcarFicha(r) : ''}${subTexto(r).length ? `<div class="pag">${esc(subTexto(r).join(' · '))}</div>` : ''}</div>${naFicha.has(r.chave) && (r.nomesPdf || [r.nome || '']).slice(-1)[0].length > 30 ? `<p class="pag" style="margin-top:6px;white-space:normal">O campo de nome da ficha é estreito: este nome sai cortado. Dê um nome curto acima (por exemplo, "${esc((r.arma || 'Ataque').split(' ')[0])} combo"); o nome inteiro fica no anexo.</p>` : ''}`;
      b.push(`<article class="slot atq atq-montado"><div class="slot-cab"><h3>${esc(r.nome || 'Ataque')}</h3><button class="btn peq discreto" data-acao="atq-remover" data-i="${i}" aria-label="Remover ataque" data-foco="atq-${i}-rem">${ic('x')}Remover</button></div>
        ${modo}${campo('nome', 'Nome', m.nome, m.modo === 'livre' ? 'ex.: Chute, Mordida, Arma Espiritual' : 'automático: arma + formas')}${editar}${campo('nota', 'Nota', m.nota, 'condição ou efeito que o app não calcula')}${resultado}</article>`);
    });
    b.push(`<div class="slot-acoes">${f.ataques.length ? `<button class="btn" data-acao="atq-novo" data-modo="arma" data-foco="atq-novo-arma">${ic('mais')}Montar ataque com uma arma</button>` : ''}<button class="btn" data-acao="atq-novo" data-modo="livre" data-foco="atq-novo-livre">${ic('mais')}Escrever ataque à mão</button></div>`);
    return moldura('ataques', 'Ataques', 'Os ataques do personagem e as formas de usá-los: Ataque Poderoso, Ataque Furtivo, Arma Mágica e o que mais ele tiver, já calculados.', b.join(''));
  }

  function passoToques() {
    const d = estado.descricao;
    const campo = (k, rotulo, ph, area) => `<label class="campo"><span>${rotulo}</span>${area ? `<textarea data-digitar="descricao" data-campo="${k}" placeholder="${esc(ph)}" data-foco="d-${k}">${esc(d[k])}</textarea>` : `<input type="text" value="${esc(d[k])}" data-digitar="descricao" data-campo="${k}" placeholder="${esc(ph)}" data-foco="d-${k}">`}</label>`;
    return moldura('toques', 'Toques finais', 'Nome, idade e quem é o personagem por dentro (LB p. 71–73). Nada disso muda números; tudo vai para a ficha e para o anexo do PDF.',
      `<div class="linha-campos" style="max-width:760px">
        <div>${campo('personagem', 'Nome do personagem', 'ex.: Beldur Martelo-Fundo')}<button class="btn peq discreto" style="margin:-8px 0 12px" data-acao="sugerir-nome">${ic('dado')}Sugerir um nome do livro</button></div>
        ${campo('jogador', 'Jogador(a)', 'quem vai jogar')}
        <div>${campo('idade', 'Idade', '16 a 21 anos')}<button class="btn peq discreto" style="margin:-8px 0 12px" data-acao="rolar-idade">${ic('dado')}Rolar 1d6+15</button></div>
      </div>
      <div style="max-width:760px">
        ${campo('aparencia', 'Aparência', 'Como os outros o veem: altura, roupas, cicatrizes, um detalhe marcante.', true)}
        ${campo('personalidade', 'Personalidade', 'Dois ou três traços. Como reage a perigo, a autoridade, a um pedido de ajuda?', true)}
        ${campo('historico', 'Histórico', 'De onde vem, o que a origem significou na vida dele e por que virou aventureiro.', true)}
        ${campo('objetivo', 'Objetivo', 'O que quer conquistar, proteger ou descobrir.', true)}
      </div>`);
  }

  // ---------- passo: ficha e PDF ----------
  /** Itens com efeito no resumo: o que entrou na ficha, o que não somou e as notas. */
  function blocoItensResumo(f) {
    const xs = f.equipamento.itens.filter((i) => i.usavel && i.emUso && ((i.relatorio && (i.relatorio.aplicados.length || i.relatorio.ignorados.length)) || (i.notas || []).length || i.foraDoLimite));
    if (!xs.length) return '';
    return `<ul class="itens-efeito">${xs.map((i) => `<li><b>${esc(i.nome)}</b>${i.foraDoLimite ? ': passa do limite de itens vestidos, sem benefício' : ''}${i.relatorio && i.relatorio.aplicados.length ? ': ' + esc(i.relatorio.aplicados.join('; ')) : ''}${(i.notas || []).length ? `<span class="pag"> · ${esc(i.notas.join('; '))}</span>` : ''}${i.relatorio && i.relatorio.ignorados.length ? `<span class="pag"> · ${esc(i.relatorio.ignorados.join('; '))}</span>` : ''}</li>`).join('')}</ul>`;
  }
  function passoResumo() {
    const f = ficha;
    const pend = pendencias();
    const porPasso = Object.fromEntries(pendPorPasso(pend));
    const d = estado.descricao;
    const titulo = [f.classe ? classesPorExtenso(f) + (f.multiclasse ? `, personagem de ${f.nivel}º nível` : '') + ' (' + f.patamar.toLowerCase() + ')' : null, f.raca && f.raca.nome, f.origem && 'origem ' + f.origem.nome + (f.origem2 ? ' e ' + f.origem2.nome.replace(' (Longa Infância)', '') : '')].filter(Boolean).join(' · ');
    const det = (lista) => lista.map((x) => `${x.de} ${sinal(x.v)}`).join(', ');
    return moldura('resumo', 'Ficha e PDF', 'Confira a ficha e baixe o PDF. Ele usa a ficha oficial editável: os campos continuam editáveis depois.',
      `${pend.length ? `<div class="nota pendente">${ic('info')}<div><strong>Ainda falta escolher:</strong><ul class="pend-passos">${Object.entries(porPasso).map(([p, xs]) => `<li><span><strong>${esc(nomePasso(p))}:</strong> ${esc(resumirPend(xs))}</span> ${irBtn(p)}</li>`).join('')}</ul><p style="margin:6px 0 0">Dá para gerar o PDF mesmo assim; os campos ficam em branco.</p></div></div>` : `<div class="nota ok">${ic('check')}<div>Ficha completa.</div></div>`}
      ${f.avisos.length ? `<div class="nota alerta">${ic('alerta')}<div><strong>Atenção:</strong><ul>${f.avisos.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div></div>` : ''}
      <div class="exportar">
        <button class="btn primario" data-acao="pdf" ${ui.gerando ? 'disabled' : ''}>${ui.gerando ? '<span class="carregando"></span>Gerando…' : ic('pdf') + 'Baixar PDF editável'}</button>
        <label class="check"><input type="checkbox" data-mudar="anexo" ${ui.anexo ? 'checked' : ''}> Incluir anexo com as regras (habilidades, magias, itens)</label>
      </div>
      <div class="exportar"><button class="btn" data-acao="salvar-json">${ic('salvar')}Salvar ficha (.json)</button><span class="dica">Para abrir de novo aqui, em outro navegador ou computador.</span></div>
      <div class="folha">
        <section class="largo"><h3>${esc(d.personagem || 'Personagem sem nome')}</h3><p class="regra" style="margin:0">${esc(titulo || 'Raça, classe e origem ainda não escolhidas')}${d.jogador ? ` · jogador(a): ${esc(d.jogador)}` : ''}${d.idade ? ` · ${esc(d.idade)}${/^\s*\d+\s*$/.test(d.idade) ? ' anos' : ''}` : ''}</p></section>
        <section><h3>Atributos</h3><div class="painel-atrs" style="margin:0">${R.ATRS.map((k) => `<div><small>${R.ABREV[k].toUpperCase()}</small><b>${String(f.atributos[k]).replace('-', '–')}</b></div>`).join('')}</div>
          <table class="tabela" style="margin-top:10px"><tbody>
            <tr><td>PV</td><td class="n total">${f.pv ?? '—'}</td><td class="pag">${esc(det(f.pvDet))}</td></tr>
            <tr><td>PM</td><td class="n total">${f.pm ?? '—'}</td><td class="pag">${esc(det(f.pmDet))}</td></tr>
            <tr><td>Defesa</td><td class="n total">${f.defesa.total}</td><td class="pag">10${f.defesa.atributo ? ` + ${R.ABREV[f.defesa.atributo]} ${f.defesa.valorAtributo}` : ''}${f.defesa.armadura ? ` + armadura ${f.defesa.armadura}` : ''}${f.defesa.escudo ? ` + escudo ${f.defesa.escudo}` : ''}${f.defesa.detalhes.length ? ' + ' + esc(det(f.defesa.detalhes)) : ''}</td></tr>
            <tr><td>Deslocamento</td><td class="n total">${dec(f.deslocamento)}m</td><td class="pag">${esc(f.tamanho)}${f.sentidos.length ? ' · ' + esc(f.sentidos.join(', ')) : ''}</td></tr>
            ${f.rd ? `<tr><td>Redução de dano</td><td class="n total">${f.rd}</td><td class="pag">${esc(f.rdDet.map((x) => x.de + ' ' + x.v).join(', '))}</td></tr>` : ''}
            ${f.conjuracoes.map((cj) => `<tr><td>CD de magia${f.conjuracoes.length > 1 ? ` <span class="pag">(${esc(cj.classe.nome.toLowerCase())})</span>` : ''}</td><td class="n total">${cj.cd}</td><td class="pag">10 + metade do nível ${Math.floor(f.nivel / 2)} ${cj.cdDet.map((x) => `${x.v < 0 ? '–' : '+'} ${esc(x.de)} ${Math.abs(x.v)}`).join(' ')}</td></tr>`
              + (f.cdVontade && f.cdVontade.a !== cj.atr && f.magias.some((m) => m.classeId === cj.classe.id && m.cdExtra) ? `<tr><td>CD de magia de Vontade</td><td class="n total">${cj.cd + f.atributos[f.cdVontade.a]}</td><td class="pag">${sinal(f.atributos[f.cdVontade.a])} de ${R.ABREV[f.cdVontade.a]} (${esc(f.cdVontade.fonte.nome)}, LB p. 44)</td></tr>` : '')
              + (cj.limitePM !== cj.nivel ? `<tr><td>Limite de PM nas magias${f.conjuracoes.length > 1 ? ` <span class="pag">(${esc(cj.classe.nome.toLowerCase())})</span>` : ''}</td><td class="n total">${cj.limitePM}</td><td class="pag">nível ${cj.nivel} ${cj.limiteDet.map((x) => `${x.v < 0 ? '–' : '+'} ${esc(x.de)} ${Math.abs(x.v)}`).join(' ')}</td></tr>` : '')).join('')}
            <tr><td>Limite de PM</td><td class="n total">${f.limitePM}</td><td class="pag">${f.multiclasse ? `o nível de personagem; habilidades e magias de classe usam o nível nela: ${esc(f.classes.map((x) => x.classe.nome.toLowerCase() + ' ' + x.nivel).join(', '))} (LB p. 181)` : 'por habilidade ou magia (o nível)'}</td></tr>
          </tbody></table></section>
        <section><h3>Ataques</h3>${f.linhasAtaque.length ? `<table class="tabela atq-tabela"><thead><tr><th>Ataque</th><th class="n">Teste</th><th>Dano</th><th>Crítico</th></tr></thead><tbody>${f.linhasAtaque.map((a) => { const sub = [...(a.quando || []), ...(a.notas || [])].concat(a.custo ? [a.custo] : []); const naF = f.ataquesNaFicha.includes(a) || f.ataquesNaFicha.some((x) => x.chave === a.chave); return `<tr class="${a.variacao ? 'variacao' : ''}"><td>${esc(a.variacao ? a.nome : a.nomeLinha || a.nome)}${naF ? '<span class="tag-ficha" title="Vai para uma das 4 linhas de ataque da ficha">ficha</span>' : ''}${sub.length ? `<div class="pag">${esc(sub.join(' · '))}</div>` : ''}</td><td class="n total">${esc(a.testeTexto)}</td><td>${esc(a.dano)}</td><td>${esc(a.critico)}</td></tr>`; }).join('')}</tbody></table><p class="pag" style="margin-top:6px">${irBtn('ataques', 'Escolher o que vai na ficha')}</p>` : '<p class="dica">Nenhuma arma ainda.</p>'}
          <h3 style="margin-top:16px">Proficiências</h3><p class="regra" style="margin:0">Armas simples, armaduras leves${f.proficiencias.length ? ', ' + esc(f.proficiencias.join(', ').toLowerCase()) : ''}.</p></section>
        <section><h3>Perícias</h3><table class="tabela"><tbody>${f.pericias.filter((p) => (p.treinada || p.outros > 0) && p.utilizavel).map((p) => `<tr><td>${esc(p.nome)}${p.treinada ? '' : ' <span class="pag">(não treinada)</span>'}${f.especialistas.includes(p.id) ? ' <span class="tag-nivel" title="Especialista (LB p. 50): 1 PM dobra o bônus de treinamento">especialista</span>' : ''}</td><td class="n total">${sinal(p.total)}</td></tr>`).join('') || '<tr><td class="dica">Nenhuma treinada ainda.</td></tr>'}</tbody></table><p class="pag" style="margin-top:6px">As outras ficam na ficha com o bônus do atributo.</p></section>
        <section><h3>Habilidades e poderes</h3><ul class="simples">${f.habilidades.map((h) => `<li><strong>${esc(h.tipo === 'santo' ? 'Poder concedido (' + h.nome + ')' : h.nome)}</strong>${nivelDaFonte(h) ? ` <span class="tag-nivel">${esc(nivelDaFonte(h))}</span>` : ''}${h.resumo ? ': ' + esc(h.resumo) : ''}</li>`).join('') || '<li class="dica">Nada ainda.</li>'}</ul>
          ${f.magias.length ? `<h3 style="margin-top:16px">Magias</h3>${[1, 2, 3, 4, 5].filter((k) => f.magias.some((m) => m.circulo === k)).map((k) => `<h4 class="circulo-tit">${k}º círculo · ${R.CUSTO_CIRCULO[k]} PM</h4><ul class="simples">${f.magias.filter((m) => m.circulo === k).map((m) => `<li><strong>${esc(m.nome)}</strong> · CD ${m.cd}${m.custo < R.CUSTO_CIRCULO[k] ? ` · ${m.custo} PM` : ''}${m.concedida ? ` <span class="pag">(${esc(m.de)})</span>` : ''}${(m.ajustes || []).length ? `<span class="pag"> · ${esc(m.ajustes.join('; '))}</span>` : ''}</li>`).join('')}</ul>`).join('')}` : ''}</section>
        <section class="largo"><h3>Equipamento</h3><p class="regra" style="margin:0">${esc(f.equipamento.itens.map((i) => i.nome + (i.qtd > 1 ? ' ×' + i.qtd : '')).join(', ') || '—')}</p><p class="pag" style="margin:6px 0 0">${pp(f.equipamento.dinheiro)} · carga ${dec(f.carga)}/${f.limiteCarga} · itens vestidos ${f.vestidos}/${f.limiteVestidos}</p>${blocoItensResumo(f)}</section>
      </div>`);
  }

  /** "Poder do 2º nível; Poder do 3º nível" vira "poderes do 2º e 3º nível". */
  function resumirPend(textos) {
    const vagas = textos.map((t) => /^Poder do (\d+)º nível$/.exec(t)).filter(Boolean).map((m) => m[1] + 'º');
    const resto = textos.filter((t) => !/^Poder do \d+º nível$/.test(t));
    if (vagas.length) resto.unshift(vagas.length === 1 ? `Poder do ${vagas[0]} nível` : `Poderes do ${vagas.slice(0, -1).join(', ')} e ${vagas[vagas.length - 1]} nível`);
    return resto.join('; ');
  }
  function pendPorPasso(pend) {
    const m = new Map();
    pend.forEach((p) => { if (!m.has(p.passo)) m.set(p.passo, []); m.get(p.passo).push(p.texto); });
    return PASSOS.map((p) => p.id).filter((id) => m.has(id)).map((id) => [id, m.get(id)]);
  }
  /** Etiqueta de nível de uma habilidade ou poder no resumo: "5º" ou, em multiclasse, "soldado 2º". */
  const nivelDaFonte = (h) => {
    if (h.nivelVaga > 1) return h.nivelVaga + 'º';
    if (h.tipo !== 'habilidade-classe') return null;
    if (ficha.multiclasse) return D.classesPorId[h.classeId].nome.toLowerCase() + ' ' + h.desde + 'º';
    return h.desde > 1 ? h.desde + 'º' : null;
  };
  /** "Ladino 3 / Clérigo de Santa Crysnia 1": cada classe com o nível nela, santo e tradição incluídos. */
  const classesPorExtenso = (f) => f.classes.map((x) => x.classe.nome + (x.classe.id === 'clerigo' && f.santo ? ' de ' + f.santo.nome : '') + (x.classe.id === 'mago' && f.tradicao ? ' (' + f.tradicao.nome.replace('Tradição ', '') + ')' : '') + ' ' + x.nivel).join(' / ');

  const RENDER = { inicio: passoInicio, atributos: passoAtributos, raca: passoRaca, classe: passoClasse, origem: passoOrigem, pericias: passoPericias, poderes: passoPoderes, equipamento: passoEquipamento, magias: passoMagias, ataques: passoAtaques, toques: passoToques, resumo: passoResumo };

  // ---------- render ----------
  const elNav = document.getElementById('nav');
  const elCorpo = document.getElementById('corpo');
  const elPainel = document.getElementById('painel');

  function renderNav() {
    const pend = {};
    pendencias().forEach((p) => { pend[p.passo] = (pend[p.passo] || 0) + 1; });
    elNav.innerHTML = `<ol>${PASSOS.map((p) => {
      const n = pend[p.id] || 0;
      const feito = !n && passoCompleto(p.id) && p.id !== 'resumo';
      return `<li class="${feito ? 'feito' : ''} ${p.id === passoAtual ? 'atual' : ''}"><button data-acao="ir" data-passo="${p.id}" ${p.id === passoAtual ? 'aria-current="step"' : ''}><span class="ic-passo">${ic(ICONE_PASSO[p.id])}</span><span class="nome-passo">${p.nome}</span>${n ? `<span class="pend" title="${n} pendência(s)">${n}</span>` : feito ? `<span class="ok-passo" title="Passo completo">${ic('check')}</span>` : ''}</button></li>`;
    }).join('')}</ol>
    <div class="rodape-nav">Regras de <em>A Lenda de Ghanor RPG</em> (Jambô)${comDB() ? ' e da <em>Dragão Brasil Especial Ghanor</em>' : ''}.</div>`;
  }

  function centralizarPasso() {
    const atual = elNav.querySelector('.atual');
    if (atual && elNav.scrollWidth > elNav.clientWidth) elNav.scrollLeft = atual.offsetLeft - (elNav.clientWidth - atual.offsetWidth) / 2;
  }
  function renderPainel() {
    const f = ficha;
    const d = estado.descricao;
    const quem = [f.raca && f.raca.nome, f.classe && f.rotuloClasses, f.origem && f.origem.nome].filter(Boolean).join(' · ') || 'Raça, classe e origem ainda em aberto';
    const pend = pendencias();
    const treinadas = f.pericias.filter((p) => p.treinada);
    const n = f.nivel;
    const ativo = document.activeElement;
    const foco = ativo && elPainel.contains(ativo) && ativo.dataset ? ativo.dataset.foco : null;
    const rolagem = elPainel.firstElementChild ? elPainel.firstElementChild.scrollTop : 0;
    const MAX_MAGIAS = 6;
    const sec = [
      ['Limite PM', n + (f.conjuracoes.length === 1 && f.conjuracoes[0].limitePM !== n ? ` · magias ${f.conjuracoes[0].limitePM}` : ''), f.multiclasse ? `Máximo de PM por uso: ${n} (nível de personagem); habilidades e magias de classe usam o nível nela (${f.classes.map((x) => x.classe.nome.toLowerCase() + ' ' + x.nivel).join(', ')})` : 'Máximo de PM numa habilidade ou magia'],
      f.rd ? ['RD', f.rd, 'Redução de dano: ' + f.rdDet.map((x) => x.de + ' ' + x.v).join(', ')] : null,
      f.conjuracoes.length ? ['CD magia', [...new Set(f.conjuracoes.map((x) => x.cd))].join('/'), 'CD das magias de classe' + (f.conjuracoes.length > 1 ? ': ' + f.conjuracoes.map((x) => `${x.classe.nome.toLowerCase()} ${x.cd}`).join(', ') : '')] : null,
      f.magias.some((m) => m.cdExtra) ? ['CD Vontade', [...new Set(f.magias.filter((m) => m.cdExtra).map((m) => m.cd))].join('/'), `CD das magias com resistência de Vontade: ${sinal(f.atributos[f.cdVontade.a])} de ${R.ABREV[f.cdVontade.a]} (${f.cdVontade.fonte.nome})`] : null,
      f.conjurador ? ['Círculo', f.circuloMax + 'º', 'Maior círculo que você lança'] : null,
    ].filter(Boolean);
    elPainel.innerHTML = `<div class="painel-in">
      <div class="ident"><h2>${esc(d.personagem || 'Sem nome')}</h2><p class="quem">${esc(quem)}</p>
        <div class="nivel-ctrl" role="group" aria-label="Nível do personagem"><button data-acao="nivel" data-v="${n - 1}" ${n <= 1 ? 'disabled' : ''} aria-label="Baixar um nível" data-foco="pn-menos">${ic('menos')}</button><span class="nivel-valor"><b class="num">${n}º</b> nível<small>${esc(f.patamar)}</small></span><button data-acao="nivel" data-v="${n + 1}" ${n >= R.NIVEL_MAX ? 'disabled' : ''} aria-label="Subir um nível" data-foco="pn-mais">${ic('mais')}</button></div></div>
      <div class="painel-atrs">${R.ATRS.map((k) => `<div title="${R.NOME_ATR[k]}" data-k="${k}"><small>${R.ABREV[k].toUpperCase()}</small><b>${String(f.atributos[k]).replace('-', '–')}</b></div>`).join('')}</div>
      <div class="painel-stats"><div data-k="pv"><small>PV</small><b>${f.pv ?? '—'}</b></div><div data-k="pm"><small>PM</small><b>${f.pm ?? '—'}</b></div><div data-k="defesa"><small>Defesa</small><b>${f.defesa.total}</b></div><div data-k="desloc"><small>Desloc.</small><b>${dec(f.deslocamento)}m</b></div></div>
      <dl class="painel-sec">${sec.map(([k, v, t]) => `<div title="${esc(t)}"><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <div class="bloco-extra">
        <h3>Perícias treinadas ${treinadas.length ? `<small>${treinadas.length}</small>` : ''}</h3>${treinadas.length ? `<ul>${treinadas.map((p) => `<li><span>${esc(p.nome)}${f.especialistas.includes(p.id) ? ' <i class="esp" title="Especialista: 1 PM dobra o treino">esp.</i>' : ''}</span><b>${sinal(p.total)}</b></li>`).join('')}</ul>` : '<p class="pag">Nenhuma ainda.</p>'}
        ${f.ataquesNaFicha.length ? `<h3>Ataques</h3><ul>${f.ataquesNaFicha.map((a) => `<li><span>${esc(a.nomeLinha || a.nome)}</span><b>${esc(a.testeTexto)} · ${esc(a.dano)}</b></li>`).join('')}</ul>` : ''}
        ${f.magias.length ? `<h3>Magias <small>${f.magias.length}</small></h3><ul>${f.magias.slice(0, MAX_MAGIAS).map((m) => `<li><span>${esc(m.nome)}</span><b>${m.circulo}º · CD ${m.cd}</b></li>`).join('')}${f.magias.length > MAX_MAGIAS ? `<li class="mais"><button data-acao="ir" data-passo="magias">e mais ${f.magias.length - MAX_MAGIAS}</button></li>` : ''}</ul>` : ''}
      </div>
      <div class="bloco-pend">${pend.length ? `<h3>Pendências <small>${pend.length}</small></h3><ul class="pend-lista">${pendPorPasso(pend).slice(0, 6).map(([p, xs]) => `<li><button data-acao="ir" data-passo="${p}">${esc(nomePasso(p))}</button> ${esc(resumirPend(xs))}</li>`).join('')}${pendPorPasso(pend).length > 6 ? `<li class="mais">e mais em outros passos</li>` : ''}</ul>` : `<p class="tudo-ok">${ic('check')}Nada pendente</p>`}</div>
    </div>`;
    if (elPainel.firstElementChild) elPainel.firstElementChild.scrollTop = rolagem;
    // o número que mudou pisca em dourado: mostra o que a última escolha alterou na ficha
    elPainel.querySelectorAll('[data-k]').forEach((el) => {
      const v = el.textContent;
      if (ui.painelAntes && ui.painelAntes[el.dataset.k] !== undefined && ui.painelAntes[el.dataset.k] !== v) el.classList.add('mudou');
      (ui.painelAntes = ui.painelAntes || {})[el.dataset.k] = v;
    });
    if (foco) { const el = [...elPainel.querySelectorAll('[data-foco]')].find((x) => x.dataset.foco === foco); if (el && !el.disabled) el.focus({ preventScroll: true }); }
  }

  function renderCorpo(irAoTopo) {
    const ativo = document.activeElement;
    const foco = ativo && elCorpo.contains(ativo) && ativo.dataset ? ativo.dataset.foco : null;
    const sel = foco && typeof ativo.selectionStart === 'number' ? [ativo.selectionStart, ativo.selectionEnd] : null;
    const rolagens = {};
    elCorpo.querySelectorAll('[data-rolagem]').forEach((el) => { rolagens[el.dataset.rolagem] = el.scrollTop; });
    const abertos = new Set([...elCorpo.querySelectorAll('details[data-id][open]')].map((x) => x.dataset.id));
    elCorpo.innerHTML = (RENDER[passoAtual] || passoInicio)();
    ui.entrar = false;
    elCorpo.querySelectorAll('details[data-id]').forEach((x) => { if (abertos.has(x.dataset.id)) x.open = true; });
    if (!irAoTopo) elCorpo.querySelectorAll('[data-rolagem]').forEach((el) => { if (rolagens[el.dataset.rolagem]) el.scrollTop = rolagens[el.dataset.rolagem]; });
    if (foco) {
      const el = [...elCorpo.querySelectorAll('[data-foco]')].find((x) => x.dataset.foco === foco);
      if (el && !el.disabled) {
        el.focus({ preventScroll: true });
        if (sel && el.setSelectionRange) { try { el.setSelectionRange(sel[0], sel[1]); } catch (e) { /* tipo sem seleção */ } }
      }
    }
    if (irAoTopo) {
      window.scrollTo(0, 0); elCorpo.focus({ preventScroll: true });
      elCorpo.classList.remove('entrando'); void elCorpo.offsetWidth; elCorpo.classList.add('entrando');
      clearTimeout(ui.tEntrada); ui.tEntrada = setTimeout(() => elCorpo.classList.remove('entrando'), 700);
    } else if (ui.rolarPara) {
      const alvo = document.getElementById(ui.rolarPara);
      if (alvo && alvo.getBoundingClientRect().top < 60) alvo.scrollIntoView({ block: 'start' });
    }
    ui.rolarPara = null;
    document.title = (estado.descricao.personagem ? estado.descricao.personagem + ' · ' : '') + nomePasso(passoAtual) + ' · Ghanor Fichas';
  }

  function atualizar(mut, opcoes = {}) {
    if (mut) mut(estado);
    salvar();
    ficha = R.calcular(estado);
    renderNav();
    renderPainel();
    if (opcoes.corpo !== false) renderCorpo();
  }
  function irPara(id) {
    if (!RENDER[id]) return;
    passoAtual = id;
    salvar();
    renderNav();
    centralizarPasso();
    renderCorpo(true);
  }

  // ---------- avisos rápidos ----------
  const elVoo = document.getElementById('voo');
  let tVoo = null;
  function voo(msg) {
    elVoo.textContent = msg;
    elVoo.hidden = false;
    clearTimeout(tVoo);
    tVoo = setTimeout(() => { elVoo.hidden = true; }, 3600);
  }

  // ---------- tema: segue o sistema até a pessoa escolher; a escolha fica neste navegador ----------
  // (o <head> do index.html aplica o mesmo tema antes de pintar, para não piscar o claro)
  const CHAVE_TEMA = 'ghanor-fichas:tema';
  const temaSistema = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  let temaEscolhido = (() => { try { return localStorage.getItem(CHAVE_TEMA); } catch (e) { return null; } })();
  const temaDoSistema = () => (temaSistema && temaSistema.matches ? 'escuro' : 'claro');
  function aplicarTema() {
    const t = temaEscolhido === 'escuro' || temaEscolhido === 'claro' ? temaEscolhido : temaDoSistema();
    document.documentElement.dataset.tema = t;
    const b = document.querySelector('[data-acao="tema"]');
    if (!b) return;
    const rotulo = t === 'escuro' ? 'Usar o tema claro' : 'Usar o tema noturno';
    b.innerHTML = ic(t === 'escuro' ? 'sol' : 'lua');
    b.setAttribute('aria-label', rotulo);
    b.title = rotulo;
  }
  if (temaSistema && temaSistema.addEventListener) temaSistema.addEventListener('change', aplicarTema);

  // ---------- arquivos ----------
  function baixar(blob, nome) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = nome;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  const nomeArquivo = (ext) => 'ficha-' + (D.slug(estado.descricao.personagem || '') || 'ghanor') + '.' + ext;

  // dados rolados
  function rolarDados(qtd, faces) { return Array.from({ length: qtd }, () => 1 + Math.floor(Math.random() * faces)); }
  function rolar4d6() {
    const d = rolarDados(4, 6).sort((x, y) => y - x);
    return { total: d[0] + d[1] + d[2], dados: d };
  }

  // ---------- ações ----------
  const ACOES = {
    ir: (el) => irPara(el.dataset.passo),
    nova: () => {
      if (!window.confirm('Apagar a ficha atual e começar do zero? Se quiser guardá-la, use Salvar antes.')) return;
      const db = estado.fontes.db;
      estado = R.estadoNovo();
      estado.fontes.db = db;
      ui.buscaOrigem = ''; ui.buscaPoder = {}; ui.fontePoder = {}; ui.aberto = null; ui.circulo = 1;
      passoAtual = 'inicio';
      atualizar(null);
      voo('Ficha nova em branco.');
    },
    abrir: () => document.getElementById('arquivo').click(),
    tema: () => {
      const novo = document.documentElement.dataset.tema === 'escuro' ? 'claro' : 'escuro';
      // voltar ao mesmo tema do sistema apaga a escolha: daí em diante, segue o sistema de novo
      temaEscolhido = novo === temaDoSistema() ? null : novo;
      try { if (temaEscolhido) localStorage.setItem(CHAVE_TEMA, temaEscolhido); else localStorage.removeItem(CHAVE_TEMA); } catch (e) { /* sem armazenamento: vale só nesta visita */ }
      aplicarTema();
    },
    'salvar-json': () => {
      baixar(new Blob([JSON.stringify({ app: 'ghanor-fichas', ...estado }, null, 2)], { type: 'application/json' }), nomeArquivo('json'));
      voo('Arquivo salvo. Use “Abrir” para carregá-lo de novo.');
    },
    pdf: async () => {
      ui.gerando = true;
      renderCorpo();
      try {
        const { bytes, faltando } = await G.pdf.gerarPDF(ficha, estado, { anexo: ui.anexo });
        baixar(new Blob([bytes], { type: 'application/pdf' }), nomeArquivo('pdf'));
        if (faltando.length && window.console) console.warn('[ghanor-fichas] campos não encontrados no PDF:', faltando);
        voo('PDF pronto. Os campos continuam editáveis em qualquer leitor de PDF.');
      } catch (err) {
        if (window.console) console.error(err);
        voo('Não foi possível gerar o PDF: ' + (err && err.message ? err.message : err));
      } finally {
        ui.gerando = false;
        renderCorpo();
      }
    },
    metodo: (el) => atualizar((s) => {
      s.atributos.metodo = el.dataset.v;
      if (el.dataset.v === 'pontos') R.ATRS.forEach((k) => { s.atributos.base[k] = Math.max(-1, Math.min(4, Number(s.atributos.base[k]) || 0)); });
    }),
    'atr-mais': (el) => atualizar((s) => { s.atributos.base[el.dataset.atr] = Math.min(4, (Number(s.atributos.base[el.dataset.atr]) || 0) + 1); }),
    'atr-menos': (el) => atualizar((s) => { s.atributos.base[el.dataset.atr] = Math.max(-1, (Number(s.atributos.base[el.dataset.atr]) || 0) - 1); }),
    'rolar-tudo': () => atualizar((s) => {
      const r = Array.from({ length: 6 }, rolar4d6);
      s.atributos.rolagens = r.map((x) => x.total);
      s.atributos.rolagensDados = r.map((x) => x.dados);
      s.atributos.atribuicao = {};
    }),
    'rolar-menor': () => atualizar((s) => {
      const rol = s.atributos.rolagens;
      let i = 0;
      rol.forEach((n, k) => { if (n < rol[i]) i = k; });
      const r = rolar4d6();
      rol[i] = r.total;
      s.atributos.rolagensDados = s.atributos.rolagensDados || [];
      s.atributos.rolagensDados[i] = r.dados;
      voo(`Nova rolagem no lugar do menor valor: ${r.total}.`);
    }),
    raca: (el) => {
      if (el.dataset.id === estado.raca) return;
      ui.entrar = true;
      atualizar((s) => { s.raca = el.dataset.id; limparEscolhas(['raca:', 'raca.', 'mutacao.', 'origem2:']); limparVagas(s, 'mutacao'); });
    },
    classe: (el) => {
      if (el.dataset.id === estado.classe) return;
      ui.entrar = true;
      ui.aberto = null; ui.circulo = 1; ui.fontePoder = {}; ui.magiaClasse = null;
      atualizar((s) => {
        const antes = R.progressao(s);
        const velha = s.classe;
        const nova = el.dataset.id;
        // as magias acompanham a classe: a principal guarda em s.magias, as outras em s.magiasDe
        const guardadas = { ...(s.magiasDe || {}) };
        if (velha && (s.magias || []).length) guardadas[velha] = s.magias;
        s.magias = guardadas[nova] || [];
        delete guardadas[nova];
        s.magiasDe = guardadas;
        s.classe = nova;
        // um nível marcado com a nova classe principal deixa de ser troca
        s.classeNoNivel = Object.fromEntries(Object.entries(s.classeNoNivel || {}).filter(([, c]) => c !== nova));
        // perícias de classe só vêm da classe do 1º nível (LB p. 25)
        limparEscolhas(['classe:pericias', 'classe:ou']);
        ajustarProgressao(s, antes);
      });
    },
    'sem-multiclasse': () => {
      ui.aberto = null;
      atualizar((s) => { const antes = R.progressao(s); s.classeNoNivel = {}; ajustarProgressao(s, antes); });
      voo(`Todos os níveis em ${ficha.classe.nome.toLowerCase()}: ${ficha.pv} PV e ${ficha.pm} PM.`);
    },
    origem: (el) => {
      if (el.dataset.id === estado.origem) return;
      ui.entrar = true;
      atualizar((s) => {
        s.origem = el.dataset.id;
        limparEscolhas(['origem:']);
        s.equipamento.origem = {};
      });
    },
    santo: (el) => atualizar((s) => {
      s.escolhas['classe:santo'] = el.dataset.id;
      filtrarMagiasDaLista(s, 'clerigo', 'Algumas magias saíram: não estão na lista deste santo.');
    }),
    tradicao: (el) => atualizar((s) => {
      s.escolhas['classe:tradicao'] = el.dataset.id;
      delete s.escolhas['tradicao:elemento'];
      filtrarMagiasDaLista(s, 'mago', 'Algumas magias saíram: não estão na lista desta tradição.');
    }),
    escolha: (el) => atualizar((s) => {
      const k = el.dataset.chave;
      if (s.escolhas[k] === el.dataset.v) delete s.escolhas[k]; else s.escolhas[k] = el.dataset.v;
    }),
    lista: (el) => atualizar((s) => {
      const k = el.dataset.chave;
      const max = Number(el.dataset.max) || 99;
      const v = el.dataset.v;
      let arr = (s.escolhas[k] || []).slice();
      if (arr.includes(v)) {
        arr = arr.filter((x) => x !== v);
        if (k === 'raca.mutacoes:mutacoes') limparEscolhas(['mutacao.' + v + ':']);
      } else if (max === 1) arr = [v];
      else if (arr.length < max) arr.push(v);
      s.escolhas[k] = arr;
    }),
    pericia: (el) => atualizar((s) => {
      const k = el.dataset.chave;
      const sub = el.dataset.sub;
      const max = Number(el.dataset.max) || 99;
      const base = el.dataset.v;
      const alvo = sub ? (s.escolhas[k] = s.escolhas[k] || {}) : null;
      let arr = ((sub ? alvo[sub] : s.escolhas[k]) || []).slice();
      const existente = arr.find((x) => x.split(':')[0] === base);
      if (existente) arr = arr.filter((x) => x !== existente);
      else if (arr.length < max) {
        if (base === 'oficio') {
          const usados = ficha.treinadas.filter((t) => t.startsWith('oficio:')).map((t) => t.split(':')[1]);
          arr.push('oficio:' + (R.OFICIOS.find((o) => !usados.includes(o)) || 'artesão'));
        } else arr.push(base);
      }
      if (sub) alvo[sub] = arr; else s.escolhas[k] = arr;
    }),
    limpar: (el) => atualizar((s) => { delete s.escolhas[el.dataset.chave]; }),
    'escolha-magia-atr': (el) => atualizar((s) => {
      const v = s.escolhas[el.dataset.chave] || {};
      s.escolhas[el.dataset.chave] = { ...v, atr: el.dataset.v };
    }),
    nivel: (el) => {
      const v = Math.max(1, Math.min(R.NIVEL_MAX, Number(el.dataset.v) || 1));
      if (v === ficha.nivel) return;
      ui.aberto = null;
      atualizar((s) => { s.nivel = v; });
      voo(`${v}º nível (${ficha.patamar})${ficha.classe ? `: ${ficha.pv} PV e ${ficha.pm} PM` : ''}.`);
    },
    'abrir-vaga': (el) => { ui.aberto = el.dataset.id; ui.rolarPara = 'slot-' + el.dataset.id; renderCorpo(); },
    'fechar-vaga': () => { ui.aberto = ''; renderCorpo(); },
    'fonte-poder': (el) => { ui.fontePoder[el.dataset.id] = el.dataset.v; renderCorpo(); },
    circulo: (el) => { ui.circulo = el.dataset.v === 'fora' ? 'fora' : Number(el.dataset.v); renderCorpo(); },
    'grupo-poder': (el) => { ui.grupoPoder[el.dataset.id] = el.dataset.v; renderCorpo(); },
    poder: (el) => {
      const k = el.dataset.chave;
      const sub = el.dataset.sub;
      ui.aberto = null;
      ui.rolarPara = 'slot-' + k + (sub ? '.' + sub : '');
      atualizar((s) => {
        const novo = el.dataset.id ? { id: el.dataset.id, ...(el.dataset.fonte ? { fonte: el.dataset.fonte } : {}) } : null;
        if (sub) { s.escolhas[k] = { ...(s.escolhas[k] || {}), [sub]: novo }; } else if (novo) s.escolhas[k] = novo; else delete s.escolhas[k];
      });
    },
    armadura: (el) => atualizar((s) => { s.equipamento.armadura = el.dataset.id; }),
    'rolar-dinheiro': (el) => {
      const m = /^(\d+)d(\d+)$/.exec(el.dataset.expr);
      const d = rolarDados(Number(m[1]), Number(m[2]));
      const total = d.reduce((x, y) => x + y, 0);
      atualizar((s) => { if (el.dataset.alvo === 'inicial') s.equipamento.dinheiroInicial = total; else s.equipamento.origem = { ...s.equipamento.origem, [el.dataset.i]: total }; });
      voo(`${el.dataset.expr}: ${d.join(' + ')} = ${total} PP`);
    },
    'origem-alt': (el) => atualizar((s) => { s.equipamento.origem = { ...s.equipamento.origem, [el.dataset.i]: Number(el.dataset.v) }; }),
    'loja-cat': (el) => { ui.loja.cat = el.dataset.v; renderCorpo(); },
    comprar: (el) => {
      atualizar((s) => {
        const c = s.equipamento.compras = (s.equipamento.compras || []).slice();
        const ja = c.find((x) => x.ref === el.dataset.ref);
        if (ja) ja.qtd = (Number(ja.qtd) || 1) + 1; else c.push({ ref: el.dataset.ref, qtd: 1 });
      });
      voo(`${D.catalogo[el.dataset.ref].nome} na mochila.`);
    },
    'compra-qtd': (el) => atualizar((s) => {
      const c = s.equipamento.compras;
      const i = Number(el.dataset.i);
      c[i].qtd = (Number(c[i].qtd) || 1) + Number(el.dataset.d);
      if (c[i].qtd <= 0) c.splice(i, 1);
      reindexarUso(s, 'compra.');
    }),
    'extra-add': () => {
      const nome = document.getElementById('extra-nome').value.trim();
      const esp = Number(String(document.getElementById('extra-esp').value).replace(',', '.')) || 0;
      if (!nome) { document.getElementById('extra-nome').focus(); voo('Escreva o nome do item.'); return; }
      atualizar((s) => { s.equipamento.extras = [...(s.equipamento.extras || []), { nome, espacos: esp }]; });
    },
    'poss-cat': (el) => { ui.poss.cat = el.dataset.v; renderCorpo(); },
    'poss-add': (el) => {
      const novo = el.dataset.magico ? { magico: el.dataset.magico } : { ref: el.dataset.ref, melhorias: [] };
      atualizar((s) => { s.equipamento.possuidos = [...(s.equipamento.possuidos || []), novo]; });
      const nome = el.dataset.magico ? D.itensMagicosPorId[el.dataset.magico].nome : D.catalogo[el.dataset.ref].nome;
      voo(`${nome} entrou nos itens que o personagem já tem.`);
      const alvo = document.getElementById('poss-' + (estado.equipamento.possuidos.length - 1));
      if (alvo) alvo.scrollIntoView({ block: 'nearest' });
    },
    'ataque-ficha': (el) => atualizar((s) => {
      const k = el.dataset.chave;
      let arr = (Array.isArray(s.ataquesNaFicha) ? s.ataquesNaFicha : ficha.ataquesNaFicha.map((l) => l.chave)).filter((x) => ficha.linhasAtaque.some((l) => l.chave === x));
      if (arr.includes(k)) arr = arr.filter((x) => x !== k); else if (arr.length < ficha.linhasAtaquePDF) arr = arr.concat(k);
      s.ataquesNaFicha = arr;
    }),
    'ataque-ficha-auto': () => atualizar((s) => { s.ataquesNaFicha = null; }),
    'atq-novo': (el) => atualizar((s) => {
      const id = 'a' + Date.now().toString(36);
      const novo = el.dataset.modo === 'livre'
        ? { id, modo: 'livre', nome: '', livre: {}, pm: 0, nota: '' }
        : { id, modo: 'arma', arma: (ficha.ataques[0] || {}).chave || null, formas: [], ataque: 0, dano: '', margem: 0, pm: 0, nota: '', nome: '' };
      s.ataquesManuais = (s.ataquesManuais || []).concat(novo);
      if (Array.isArray(s.ataquesNaFicha) && s.ataquesNaFicha.length < ficha.linhasAtaquePDF) s.ataquesNaFicha = s.ataquesNaFicha.concat('manual.' + id);
    }),
    'atq-remover': (el) => atualizar((s) => {
      const i = Number(el.dataset.i);
      const m = (s.ataquesManuais || [])[i];
      s.ataquesManuais = (s.ataquesManuais || []).filter((_, k) => k !== i);
      if (m && Array.isArray(s.ataquesNaFicha)) s.ataquesNaFicha = s.ataquesNaFicha.filter((x) => x !== 'manual.' + m.id);
    }),
    'atq-modo': (el) => atualizar((s) => {
      const i = Number(el.dataset.i);
      const m = s.ataquesManuais[i];
      if (!m || m.modo === el.dataset.v) return;
      // ao passar para "escrito à mão", começa com os números que o app calculou
      if (el.dataset.v === 'livre') {
        const r = ficha.ataquesManuais[i] || {};
        const l = m.livre || {};
        if (!l.teste && !l.dano && r.testeTexto && r.testeTexto !== '—') m.livre = { teste: r.testeTexto, dano: r.dano, critico: r.critico, alcance: r.alcance && r.alcance !== '—' ? r.alcance : '', tipo: r.tipo || '' };
        if (!m.nome && r.nome) m.nome = r.nome;
      }
      m.modo = el.dataset.v;
    }),
    'atq-forma': (el) => atualizar((s) => {
      const m = s.ataquesManuais[Number(el.dataset.i)];
      if (!m) return;
      const v = el.dataset.v;
      m.formas = (m.formas || []).includes(v) ? m.formas.filter((x) => x !== v) : (m.formas || []).concat(v);
    }),
    'poss-remover': (el) => atualizar((s) => { s.equipamento.possuidos = s.equipamento.possuidos.filter((_, i) => i !== Number(el.dataset.i)); }),
    'poss-melhoria': (el) => atualizar((s) => {
      const p = s.equipamento.possuidos[Number(el.dataset.i)];
      const atuais = p.melhorias || [];
      const id = el.dataset.m;
      // desmarcar uma melhoria tira as que dependem dela (Certeira leva Pungente)
      if (atuais.includes(id)) { const fora = R.dependentesDe(id, atuais); p.melhorias = atuais.filter((x) => !fora.includes(x)); }
      else p.melhorias = [...atuais, id];
    }),
    'extra-remover': (el) => atualizar((s) => { s.equipamento.extras = s.equipamento.extras.filter((_, i) => i !== Number(el.dataset.i)); }),
    magia: (el) => atualizar((s) => {
      const id = el.dataset.id;
      const cid = el.dataset.classe || s.classe;
      const atuais = R.magiasEscolhidasDe(s, cid);
      definirMagias(s, cid, atuais.includes(id) ? atuais.filter((x) => x !== id) : [...atuais, id]);
    }),
    'magias-limpar-fora': (el) => atualizar((s) => filtrarMagiasDaLista(s, el.dataset.classe || s.classe)),
    'magia-classe': (el) => { ui.magiaClasse = el.dataset.v; ui.circulo = 1; renderCorpo(); },
    'sugerir-nome': () => atualizar((s) => { s.descricao.personagem = sugerirNome(); }),
    'rolar-idade': () => {
      const d = rolarDados(1, 6)[0];
      atualizar((s) => { s.descricao.idade = String(d + 15); });
      voo(`1d6+15: ${d} + 15 = ${d + 15} anos`);
    },
  };
  /** Tira das vagas por nível os poderes de uma fonte (raça sem mutações). */
  function limparVagas(s, fonte) {
    Object.keys(s.escolhas).forEach((k) => { if (/^nivel\.\d+:poder$/.test(k) && s.escolhas[k] && s.escolhas[k].fonte === fonte) delete s.escolhas[k]; });
  }
  /**
   * Depois de mudar a classe de um nível (ou a classe principal): sai o poder de classe dos níveis que
   * mudaram de classe, sai a vaga dos níveis que viraram o 1º nível de uma classe (sem poder) e saem as
   * escolhas e magias das classes que deixaram a ficha.
   */
  function ajustarProgressao(s, antes) {
    const depois = R.progressao(s);
    for (let k = 2; k <= depois.n; k++) {
      const ch = R.chaveVaga(k);
      const v = s.escolhas[ch];
      if (!v) continue;
      if (depois.nivelNaClasse[k] < 2) delete s.escolhas[ch];
      else if ((v.fonte || 'classe') === 'classe' && antes.porNivel[k] !== depois.porNivel[k]) delete s.escolhas[ch];
    }
    const ficam = new Set(depois.ordem);
    antes.ordem.filter((cid) => !ficam.has(cid)).forEach((cid) => {
      const c = D.classesPorId[cid];
      (c.escolhas || []).forEach((e) => { delete s.escolhas['classe:' + e.id]; });
      const habsQueFicam = new Set([...ficam].flatMap((x) => D.classesPorId[x].habilidades.map((h) => h.id)));
      c.habilidades.filter((h) => !habsQueFicam.has(h.id)).forEach((h) => limparEscolhas(['classe.' + h.id + ':']));
      if (cid === 'mago') limparEscolhas(['tradicao:']);
      if (s.magiasDe && s.magiasDe[cid]) { const m = { ...s.magiasDe }; delete m[cid]; s.magiasDe = m; }
    });
  }
  /** Magias de uma classe: a principal fica em s.magias, as de multiclasse em s.magiasDe[id]. */
  function definirMagias(s, cid, ids) {
    if (cid === s.classe) s.magias = ids;
    else s.magiasDe = { ...(s.magiasDe || {}), [cid]: ids };
  }
  function filtrarMagiasDaLista(s, cid, aviso) {
    const l = R.listaDeMagiasDaClasse(s, D.classesPorId[cid]);
    const antes = R.magiasEscolhidasDe(s, cid);
    const depois = antes.filter((id) => l && l.ids.includes(id));
    definirMagias(s, cid, depois);
    if (aviso && depois.length < antes.length) voo(aviso);
  }
  // compras removidas mudam os índices; o "em uso" de uma compra segue o item
  function reindexarUso(s) {
    Object.keys(s.equipamento.emUso).forEach((k) => { if (k.startsWith('compra.')) delete s.equipamento.emUso[k]; });
  }

  const MUDAR = {
    db: (el) => atualizar((s) => {
      s.fontes.db = el.checked;
      if (!el.checked) {
        const r = D.racasPorId[s.raca];
        if (r && r.fonte === 'DB') { s.raca = null; limparEscolhas(['raca:', 'raca.', 'mutacao.']); }
        const santo = D.santosPorId[s.escolhas['classe:santo']];
        if (santo && santo.fonte === 'DB') delete s.escolhas['classe:santo'];
        const t = D.tradicoesPorId[s.escolhas['classe:tradicao']];
        if (t && t.fonte === 'DB') delete s.escolhas['classe:tradicao'];
        const semDB = (ids) => ids.filter((id) => D.magias[id] && D.magias[id].fonte !== 'DB');
        s.magias = semDB(s.magias);
        s.magiasDe = Object.fromEntries(Object.entries(s.magiasDe || {}).map(([c, ids]) => [c, semDB(ids)]));
        voo('Conteúdo da Dragão Brasil retirado da ficha.');
      }
    }),
    'classe-nivel': (el) => {
      const k = Number(el.dataset.k);
      const cid = el.value;
      if (!D.classesPorId[cid] || !(k >= 2)) return;
      ui.aberto = null;
      atualizar((s) => {
        const antes = R.progressao(s);
        const t = { ...(s.classeNoNivel || {}) };
        if (cid === s.classe) delete t[k]; else t[k] = cid;
        s.classeNoNivel = t;
        ajustarProgressao(s, antes);
      });
      voo(`${k}º nível: ${D.classesPorId[cid].nome.toLowerCase()}. Agora ${ficha.rotuloClasses}, ${ficha.pv} PV e ${ficha.pm} PM.`);
    },
    'rolagem-manual': (el) => atualizar((s) => {
      const a = s.atributos;
      const rol = Array.from({ length: 6 }, (_, i) => (a.rolagens[i] == null ? null : a.rolagens[i]));
      const v = el.value === '' ? null : Math.max(3, Math.min(18, Math.round(Number(el.value)) || 3));
      rol[Number(el.dataset.i)] = v;
      a.rolagens = rol;
      a.rolagensDados = (a.rolagensDados || []).slice(0, 6);
      a.rolagensDados[Number(el.dataset.i)] = null;
    }),
    atribuir: (el) => atualizar((s) => {
      const at = s.atributos.atribuicao;
      const k = el.dataset.atr;
      if (el.value === '') { delete at[k]; return; }
      const i = Number(el.value);
      const outro = Object.keys(at).find((x) => x !== k && at[x] === i);
      if (outro) { if (at[k] != null) at[outro] = at[k]; else delete at[outro]; }
      at[k] = i;
    }),
    livre: (el) => atualizar((s) => { s.atributos.base[el.dataset.atr] = Math.round(Number(el.value)) || 0; }),
    'escolha-texto': (el) => atualizar((s) => { const v = el.value.trim().toLowerCase(); if (v) s.escolhas[el.dataset.chave] = v; else delete s.escolhas[el.dataset.chave]; }),
    'escolha-magia': (el) => atualizar((s) => { if (el.value) s.escolhas[el.dataset.chave] = { id: el.value, atr: el.dataset.atr }; else delete s.escolhas[el.dataset.chave]; }),
    origem2: (el) => atualizar((s) => { limparEscolhas(['origem2:']); if (el.value) s.escolhas['raca.longa-infancia:origem'] = el.value; else delete s.escolhas['raca.longa-infancia:origem']; }),
    'versatil-troca': (el) => atualizar((s) => {
      const v = { pericias: [], ...(s.escolhas['raca.versatil:versatil'] || {}) };
      v.troca = el.checked;
      if (el.checked) v.pericias = v.pericias.slice(0, 1); else v.poder = null;
      s.escolhas['raca.versatil:versatil'] = v;
    }),
    'oficio-esp': (el) => atualizar((s) => {
      const nova = el.value.trim().toLowerCase();
      if (!nova) return;
      const troca = (arr) => (arr || []).map((x) => (x === el.dataset.antigo ? 'oficio:' + nova : x));
      if (el.dataset.sub) s.escolhas[el.dataset.chave][el.dataset.sub] = troca(s.escolhas[el.dataset.chave][el.dataset.sub]);
      else s.escolhas[el.dataset.chave] = troca(s.escolhas[el.dataset.chave]);
    }),
    'poder-param': (el) => atualizar((s) => {
      const k = el.dataset.chave;
      const sub = el.dataset.sub;
      if (el.dataset.idx != null) {
        const atual = s.escolhas[k] || {};
        const arr = Array.isArray(atual.param) ? atual.param.slice() : [];
        arr[Number(el.dataset.idx)] = el.value || null;
        s.escolhas[k] = { ...atual, param: arr };
        return;
      }
      if (sub) s.escolhas[k][sub] = { ...s.escolhas[k][sub], param: el.value || undefined };
      else s.escolhas[k] = { ...s.escolhas[k], param: el.value || undefined };
    }),
    'eq-campo': (el) => atualizar((s) => { s.equipamento[el.dataset.campo] = el.value || null; }),
    'eq-numero': (el) => atualizar((s) => { s.equipamento[el.dataset.campo] = el.value === '' ? null : Math.max(0, Number(el.value) || 0); }),
    'origem-item': (el) => atualizar((s) => {
      const v = el.dataset.num ? (el.value === '' ? null : Math.max(0, Number(el.value) || 0)) : (el.value || null);
      s.equipamento.origem = { ...s.equipamento.origem, [el.dataset.i]: v };
    }),
    'item-livre': (el) => atualizar((s) => {
      const alvo = el.dataset.alvo;
      const ler = () => (alvo === 'espolio' ? s.escolhas['classe:espolio'] : s.equipamento.origem[alvo.split('.')[1]]) || {};
      const v = { ...ler() };
      if (el.dataset.campo === 'espacos') v.espacos = el.value === '' ? null : Number(el.value);
      else v[el.dataset.campo] = el.value || null;
      if (alvo === 'espolio') s.escolhas['classe:espolio'] = v; else s.equipamento.origem = { ...s.equipamento.origem, [alvo.split('.')[1]]: v };
    }),
    'em-uso': (el) => atualizar((s) => {
      const m = /^possuido\.(\d+)$/.exec(el.dataset.chave);
      if (m) s.equipamento.possuidos[Number(m[1])].emUso = el.checked;
      else s.equipamento.emUso = { ...s.equipamento.emUso, [el.dataset.chave]: el.checked };
    }),
    'poss-uso': (el) => atualizar((s) => { s.equipamento.possuidos[Number(el.dataset.i)].emUso = el.checked; }),
    'poss-mortifice': (el) => atualizar((s) => { s.equipamento.possuidos[Number(el.dataset.i)].mortifice = el.value || null; }),
    'poss-arcanium': (el) => atualizar((s) => { s.equipamento.possuidos[Number(el.dataset.i)].arcanium = el.checked ? { magia: null } : null; }),
    'poss-arc-magia': (el) => atualizar((s) => { s.equipamento.possuidos[Number(el.dataset.i)].arcanium = { magia: el.value || null }; }),
    'poss-param': (el) => atualizar((s) => { s.equipamento.possuidos[Number(el.dataset.i)].param = el.value || null; }),
    'poss-pagar': (el) => atualizar((s) => { s.equipamento.possuidos[Number(el.dataset.i)].pagar = el.checked; }),
    anexo: (el) => { ui.anexo = el.checked; },
    'atq-campo': (el) => atualizar((s) => {
      const m = s.ataquesManuais[Number(el.dataset.i)];
      if (!m) return;
      const campo = el.dataset.campo;
      const numero = ['ataque', 'margem', 'pm'].includes(campo);
      const v = numero ? Math.round(Number(el.value)) || 0 : el.value;
      if (campo.startsWith('livre.')) m.livre = { ...(m.livre || {}), [campo.slice(6)]: v.trim() };
      else m[campo] = typeof v === 'string' && campo !== 'nome' && campo !== 'nota' ? v.trim() : v;
    }),
  };
  const DIGITAR = {
    descricao: (el) => atualizar((s) => { s.descricao[el.dataset.campo] = el.value; }, { corpo: false }),
    'busca-origem': (el) => { ui.buscaOrigem = el.value; renderCorpo(); },
    'busca-poder': (el) => { ui.buscaPoder[el.dataset.id] = el.value; renderCorpo(); },
    'busca-loja': (el) => { ui.loja.busca = el.value; renderCorpo(); },
    'busca-poss': (el) => { ui.poss.busca = el.value; renderCorpo(); },
  };

  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-acao]');
    if (!el || el.disabled) return;
    const fn = ACOES[el.dataset.acao];
    if (fn) { ev.preventDefault(); fn(el, ev); }
  });
  document.addEventListener('change', (ev) => {
    const el = ev.target;
    if (el.dataset && el.dataset.mudar && MUDAR[el.dataset.mudar]) MUDAR[el.dataset.mudar](el, ev);
  });
  document.addEventListener('input', (ev) => {
    const el = ev.target;
    if (el.dataset && el.dataset.digitar && DIGITAR[el.dataset.digitar]) DIGITAR[el.dataset.digitar](el, ev);
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && ev.target.id === 'extra-nome') { ev.preventDefault(); ACOES['extra-add'](); }
  });
  document.getElementById('arquivo').addEventListener('change', (ev) => {
    const arq = ev.target.files && ev.target.files[0];
    if (!arq) return;
    const leitor = new FileReader();
    leitor.onload = () => {
      try {
        const s = JSON.parse(leitor.result);
        if (!s || s.versao !== 1 || !s.atributos) throw new Error('não é uma ficha deste app');
        delete s.app;
        estado = normalizar(s);
        passoAtual = 'resumo';
        atualizar(null);
        renderCorpo(true);
        voo('Ficha carregada' + (estado.descricao.personagem ? ': ' + estado.descricao.personagem : '') + '.');
      } catch (err) {
        voo('Não deu para abrir esse arquivo: ' + err.message + '.');
      }
      ev.target.value = '';
    };
    leitor.readAsText(arq);
  });

  // ofícios sugeridos nos campos de texto
  const dl = document.createElement('datalist');
  dl.id = 'lista-oficios';
  dl.innerHTML = R.OFICIOS.map((o) => `<option value="${esc(o)}">`).join('');
  document.body.appendChild(dl);

  if (D.problemas.length && window.console) console.warn('[ghanor-fichas] problemas nos dados:', D.problemas);
  aplicarTema();
  renderNav();
  renderPainel();
  renderCorpo();
  centralizarPasso();
})();
