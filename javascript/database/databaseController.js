/**
 * Controlador completo do Banco de Dados:
 * - Abas principais: Fichas dos Aminoácidos | Banco de Questões
 * - Grid simultâneo com 20 cards + filtros multi-seleção + busca textual
 * - Painel lateral recolhível, Visualização Detalhada (+ Mais Detalhes) e Zoom
 * - Delegação para o questionBankController quando a aba Banco de Questões está ativa
 */

import { achievementSystem } from '../core/achievementSystem.js';
import { state } from '../core/gameState.js';
import { localizationService } from '../services/localizationService.js';
import { screenManager } from '../ui/screenManager.js';
import { filterAminoAcids } from './databaseFilters.js';
import {
    renderDatabaseGrid,
    renderFilterBar,
    renderFullDetailView,
    renderSidePanel,
    renderZoomModal,
} from './databaseView.js';
import { questionBankController } from './questionBankController.js';
import { renderMainDatabaseTabs } from './questionBankView.js';

const ALL_GROUPS = ['nonpolar', 'polar', 'aromatic', 'acidic', 'basic'];

class DatabaseController {
    constructor() {
        this.activeTab = 'cards';
        this.activeGroups = new Set();
        this.searchQuery = '';
        this.selectedId = null;
        this.isFullDetailOpen = false;
        this.isZoomOpen = false;
    }

    /**
     * Abre o Banco de Dados na aba de Fichas (grid limpo sem painel lateral aberto).
     */
    open() {
        achievementSystem.unlock('bookworm');
        this.activeTab = 'cards';
        this.activeGroups.clear();
        this.searchQuery = '';
        this.selectedId = null;
        this.isFullDetailOpen = false;
        this.isZoomOpen = false;

        const searchInput = document.getElementById('dbSearchInput');
        if (searchInput) searchInput.value = '';

        this.render();
    }

    /**
     * Alterna entre a aba de Fichas ('cards') e a aba de Banco de Questões ('questions').
     * @param {'cards' | 'questions'} tab
     */
    switchTab(tab) {
        if (tab !== 'cards' && tab !== 'questions') return;
        this.activeTab = tab;
        if (tab === 'questions') {
            this.isFullDetailOpen = false;
            this.isZoomOpen = false;
            renderZoomModal(null, false);
            questionBankController.open();
        }
        this.render();
    }

    getActiveTab() {
        return this.activeTab;
    }

    /**
     * Fecha modais/estados transitórios ao sair do Banco de Dados.
     */
    closeOverlays() {
        this.isZoomOpen = false;
        this.isFullDetailOpen = false;
        renderZoomModal(null, false);
    }

    getFilteredItems() {
        return filterAminoAcids(state.aminoAcids, {
            activeGroups: this.activeGroups,
            searchQuery: this.searchQuery,
            lang: localizationService.getLanguage(),
        });
    }

    getSelectedAminoAcid() {
        if (!this.selectedId) return null;
        return state.aminoAcids.find((aa) => aa.id === this.selectedId) || null;
    }

    selectAminoAcid(aaId) {
        if (this.selectedId === aaId && !this.isFullDetailOpen) {
            this.selectedId = null;
        } else {
            this.selectedId = aaId;
        }
        this.render();
    }

    closeSidePanel() {
        this.selectedId = null;
        this.isFullDetailOpen = false;
        this.isZoomOpen = false;
        this.render();
    }

    openFullDetail() {
        if (!this.selectedId) return;
        this.isFullDetailOpen = true;
        this.render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    closeFullDetail() {
        this.isFullDetailOpen = false;
        this.isZoomOpen = false;
        this.render();
    }

    openZoom() {
        const aa = this.getSelectedAminoAcid();
        if (!aa || !aa.image) return;
        this.isZoomOpen = true;
        renderZoomModal(aa, true);
    }

    closeZoom() {
        this.isZoomOpen = false;
        renderZoomModal(null, false);
    }

    toggleGroupFilter(groupKey) {
        if (groupKey === 'all') {
            this.activeGroups.clear();
        } else {
            if (this.activeGroups.has(groupKey)) {
                this.activeGroups.delete(groupKey);
            } else {
                this.activeGroups.add(groupKey);
            }

            if (this.activeGroups.size === ALL_GROUPS.length) {
                this.activeGroups.clear();
            }
        }
        this.render();
    }

    setSearchQuery(query) {
        this.searchQuery = query;
        this.render();
    }

    clearSearch() {
        this.searchQuery = '';
        const searchInput = document.getElementById('dbSearchInput');
        if (searchInput) {
            searchInput.value = '';
            searchInput.focus();
        }
        this.render();
    }

    clearAllFilters() {
        this.activeGroups.clear();
        this.searchQuery = '';
        const searchInput = document.getElementById('dbSearchInput');
        if (searchInput) searchInput.value = '';
        this.render();
    }

    next() {
        if (this.activeTab === 'questions') {
            if (questionBankController.activeSubtab === 'practice') {
                questionBankController.nextQuestion();
            }
            return;
        }
        const items = this.getFilteredItems();
        if (!items.length) return;
        const currentIdx = items.findIndex((aa) => aa.id === this.selectedId);
        const nextIdx = currentIdx === -1 ? 0 : (currentIdx + 1) % items.length;
        this.selectedId = items[nextIdx].id;
        this.render();
    }

    prev() {
        if (this.activeTab === 'questions') {
            if (questionBankController.activeSubtab === 'practice') {
                questionBankController.prevQuestion();
            }
            return;
        }
        const items = this.getFilteredItems();
        if (!items.length) return;
        const currentIdx = items.findIndex((aa) => aa.id === this.selectedId);
        const prevIdx =
            currentIdx === -1
                ? items.length - 1
                : (currentIdx - 1 + items.length) % items.length;
        this.selectedId = items[prevIdx].id;
        this.render();
    }

    handleEscape() {
        if (this.activeTab === 'questions') return;
        if (this.isZoomOpen) {
            this.closeZoom();
        } else if (this.isFullDetailOpen) {
            this.closeFullDetail();
        } else if (this.selectedId) {
            this.closeSidePanel();
        }
    }

    renderCurrent() {
        this.render();
    }

    render() {
        renderMainDatabaseTabs(this.activeTab);

        if (this.activeTab === 'questions') {
            if (state.screen === 'studyScreen') {
                screenManager.setLayoutMode('wide');
            }
            renderFullDetailView(null, false);
            questionBankController.render();
            return;
        }

        const items = this.getFilteredItems();

        if (this.selectedId && !items.some((aa) => aa.id === this.selectedId)) {
            this.selectedId = null;
            this.isFullDetailOpen = false;
            this.isZoomOpen = false;
        }

        const selectedAA = this.getSelectedAminoAcid();

        if (state.screen === 'studyScreen') {
            screenManager.setLayoutMode(this.isFullDetailOpen ? 'detail' : 'wide');
        }

        renderFilterBar({
            activeGroups: this.activeGroups,
            filteredCount: items.length,
            totalCount: state.aminoAcids.length,
            searchQuery: this.searchQuery,
        });

        renderDatabaseGrid({
            items,
            selectedId: this.selectedId,
            onSelect: (aaId) => this.selectAminoAcid(aaId),
        });

        renderSidePanel(this.isFullDetailOpen ? null : selectedAA);
        renderFullDetailView(selectedAA, this.isFullDetailOpen);
        renderZoomModal(selectedAA, this.isZoomOpen);
    }
}

export const databaseController = new DatabaseController();
