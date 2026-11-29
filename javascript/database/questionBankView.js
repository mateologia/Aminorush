/**
 * Camada de visualização da aba "Banco de Questões" dentro do Banco de Dados:
 * - Subaba 1: Caderno Dissertativo (prévia pautada + geração limpa em PDF sem gabarito)
 * - Subaba 2: Prática Interativa de Múltipla Escolha (sem cronômetro, alternativas sempre embaralhadas e justificativa)
 */

import { localizationService } from '../services/localizationService.js';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

/**
 * Atualiza estado visual das abas principais do Banco de Dados (Fichas vs. Banco de Questões).
 * @param {'cards' | 'questions'} activeTab
 */
export function renderMainDatabaseTabs(activeTab) {
    const cardsTab = document.getElementById('dbCardsTab');
    const questionsTab = document.getElementById('dbQuestionsTab');
    const titleEl = document.getElementById('dbMainTitle');

    if (cardsTab) cardsTab.hidden = activeTab !== 'cards';
    if (questionsTab) questionsTab.hidden = activeTab !== 'questions';

    document.querySelectorAll('[data-action="db-switch-tab"]').forEach((btn) => {
        const isActive = btn.dataset.tab === activeTab;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
    });

    if (titleEl) {
        const titleKey = activeTab === 'questions' ? 'qbMainTitle' : 'dbTitle';
        titleEl.setAttribute('data-i18n', titleKey);
        titleEl.textContent = localizationService.t(titleKey);
    }
}

/**
 * Atualiza estado visual das subabas do Banco de Questões (Caderno Dissertativo vs. Prática Interativa).
 * @param {'essay' | 'practice'} activeSubtab
 */
export function renderQuestionBankSubtabs(activeSubtab) {
    const essayPanel = document.getElementById('qbEssayPanel');
    const practicePanel = document.getElementById('qbPracticePanel');

    if (essayPanel) essayPanel.hidden = activeSubtab !== 'essay';
    if (practicePanel) practicePanel.hidden = activeSubtab !== 'practice';

    document.querySelectorAll('[data-action="qb-switch-subtab"]').forEach((btn) => {
        const isActive = btn.dataset.subtab === activeSubtab;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
    });
}

/**
 * Renderiza a barra de filtros por bloco temático (compartilhada pelas subabas).
 */
export function renderBlockFilterBar({ blocks, activeBlockId, totalQuestions, filteredCount }) {
    const container = document.getElementById('qbBlockFilters');
    const counterEl = document.getElementById('qbBlockCounter');
    const lang = localizationService.getLanguage();

    if (container) {
        const allChip = `
            <button
                type="button"
                class="db-filter-chip${activeBlockId === 'all' ? ' active' : ''}"
                data-action="qb-filter-block"
                data-block="all"
                aria-pressed="${String(activeBlockId === 'all')}"
            >
                ${localizationService.t('qbFilterAll')} (${totalQuestions})
            </button>
        `;

        const blockChips = blocks
            .map((block) => {
                const isActive = activeBlockId === block.id;
                return `
                    <button
                        type="button"
                        class="db-filter-chip qb-block-chip${isActive ? ' active' : ''}"
                        data-action="qb-filter-block"
                        data-block="${block.id}"
                        aria-pressed="${String(isActive)}"
                    >
                        ${block.short?.[lang] || block.id}
                    </button>
                `;
            })
            .join('');

        container.innerHTML = allChip + blockChips;
    }

    if (counterEl) {
        counterEl.textContent = `${localizationService.t('dbShowing')}: ${filteredCount} / ${totalQuestions}`;
    }
}

/**
 * Renderiza a lista de prévia do Caderno Dissertativo (enunciados abertos + linhas pautadas, sem gabarito).
 */
export function renderEssayWorkbook({ blocks, questions }) {
    const listEl = document.getElementById('qbEssayList');
    if (!listEl) return;

    const lang = localizationService.getLanguage();

    // Agrupa questões na ordem dos blocos para leitura didática
    const groupedHtml = blocks
        .map((block) => {
            const blockQuestions = questions.filter((q) => q.blockId === block.id);
            if (blockQuestions.length === 0) return '';

            const itemsHtml = blockQuestions
                .map(
                    (q) => `
                        <article class="qb-essay-item">
                            <p class="qb-essay-prompt">
                                <span class="qb-q-code">${q.id}.</span>
                                ${q.essayPrompt?.[lang] || ''}
                            </p>
                            <div class="qb-ruled-lines" aria-hidden="true">
                                <div class="qb-ruled-line"></div>
                                <div class="qb-ruled-line"></div>
                                <div class="qb-ruled-line"></div>
                            </div>
                        </article>
                    `
                )
                .join('');

            return `
                <section class="qb-essay-block">
                    <h4 class="qb-essay-block-title">${block.title?.[lang] || ''}</h4>
                    ${itemsHtml}
                </section>
            `;
        })
        .filter(Boolean)
        .join('');

    listEl.innerHTML = groupedHtml;
}

/**
 * Preenche a folha oculta de impressão (#qbPrintSheet) em fundo branco,
 * com linhas pautadas e sem gabarito, pronta para salvar em PDF via window.print().
 */
export function populatePrintableSheet({ blocks, questions }) {
    const sheetEl = document.getElementById('qbPrintSheet');
    if (!sheetEl) return;

    const lang = localizationService.getLanguage();
    const title = localizationService.t('qbPrintTitle');
    const subtitle = localizationService.t('qbPrintSubtitle');
    const nameLbl = localizationService.t('qbPrintName');
    const dateLbl = localizationService.t('qbPrintDate');
    const refText = localizationService.t('qbPrintRef');

    const blocksHtml = blocks
        .map((block) => {
            const blockQuestions = questions.filter((q) => q.blockId === block.id);
            if (blockQuestions.length === 0) return '';

            const itemsHtml = blockQuestions
                .map(
                    (q) => `
                        <div class="qb-print-question">
                            <p class="qb-print-prompt">
                                <strong>${q.id}.</strong> ${q.essayPrompt?.[lang] || ''}
                            </p>
                            <div class="qb-print-lines">
                                <div class="qb-print-line"></div>
                                <div class="qb-print-line"></div>
                                <div class="qb-print-line"></div>
                                <div class="qb-print-line"></div>
                            </div>
                        </div>
                    `
                )
                .join('');

            return `
                <section class="qb-print-block">
                    <h2 class="qb-print-block-title">${block.title?.[lang] || ''}</h2>
                    ${itemsHtml}
                </section>
            `;
        })
        .filter(Boolean)
        .join('');

    sheetEl.innerHTML = `
        <div class="qb-print-header">
            <h1>🧬 ${title}</h1>
            <p class="qb-print-subtitle">${subtitle}</p>
            <div class="qb-print-meta">
                <span><strong>${nameLbl}:</strong> ______________________________________________</span>
                <span><strong>${dateLbl}:</strong> ____/____/2026</span>
            </div>
        </div>
        ${blocksHtml}
        <footer class="qb-print-footer">${refText}</footer>
    `;
}

/**
 * Renderiza a Subaba 2: Prática Interativa (Múltipla Escolha sem cronômetro, opções embaralhadas e justificativa).
 */
export function renderPracticeView({
    questions,
    blocks,
    currentIndex,
    answersMap,
    isShuffled,
    isReviewWrongOnly,
    stats,
    onSelectOption,
    onJumpToIndex,
}) {
    const lang = localizationService.getLanguage();

    const counterEl = document.getElementById('qbPracticeCounter');
    const blockBadgeEl = document.getElementById('qbPracticeBlockBadge');
    const correctCountEl = document.getElementById('qbPracticeCorrect');
    const wrongCountEl = document.getElementById('qbPracticeWrong');
    const progressEl = document.getElementById('qbPracticeProgress');
    const shuffleBtn = document.getElementById('qbShuffleBtn');
    const navStripEl = document.getElementById('qbNavStrip');
    const promptEl = document.getElementById('qbPracticePrompt');
    const optionsEl = document.getElementById('qbPracticeOptions');
    const justPanelEl = document.getElementById('qbPracticeJustification');
    const justStatusEl = document.getElementById('qbPracticeJustStatus');
    const justCodeEl = document.getElementById('qbPracticeJustCode');
    const justTextEl = document.getElementById('qbPracticeJustText');
    const prevBtn = document.getElementById('qbPrevBtn');
    const nextBtn = document.getElementById('qbNextBtn');
    const summaryEl = document.getElementById('qbPracticeSummary');
    const summaryScoreEl = document.getElementById('qbSummaryScore');
    const reviewWrongBtn = document.getElementById('qbReviewWrongBtn');

    if (correctCountEl) correctCountEl.textContent = String(stats.correct);
    if (wrongCountEl) wrongCountEl.textContent = String(stats.wrong);
    if (progressEl) progressEl.textContent = `${stats.answered} / ${stats.total}`;

    if (shuffleBtn) {
        shuffleBtn.classList.toggle('is-active', isShuffled);
        shuffleBtn.setAttribute('aria-pressed', String(isShuffled));
    }

    // Resumo ao concluir todas as questões da lista atual
    if (summaryEl) {
        const isComplete = stats.total > 0 && stats.answered === stats.total;
        summaryEl.hidden = !isComplete;
        if (isComplete && summaryScoreEl) {
            const pct = Math.round((stats.correct / stats.total) * 100);
            summaryScoreEl.textContent = `${stats.correct} / ${stats.total} (${pct}%)`;
        }
        if (reviewWrongBtn) {
            reviewWrongBtn.hidden = stats.wrong === 0 || isReviewWrongOnly;
        }
    }

    // Faixa de navegação rápida (Q01..Q40)
    if (navStripEl) {
        navStripEl.innerHTML = '';
        questions.forEach((q, idx) => {
            const ans = answersMap.get(q.id);
            const pill = document.createElement('button');
            pill.type = 'button';
            pill.className = 'qb-nav-pill';
            if (idx === currentIndex) pill.classList.add('is-current');
            if (ans?.selectedOptionId) {
                pill.classList.add(ans.isCorrect ? 'is-correct' : 'is-wrong');
            }
            pill.textContent = q.id;
            pill.title = q.id;
            pill.addEventListener('click', () => onJumpToIndex(idx));
            navStripEl.appendChild(pill);
        });
    }

    const question = questions[currentIndex];
    if (!question) {
        if (promptEl) promptEl.textContent = localizationService.t('qbEmptyPractice');
        if (optionsEl) optionsEl.innerHTML = '';
        if (justPanelEl) justPanelEl.hidden = true;
        return;
    }

    const blockMeta = blocks.find((b) => b.id === question.blockId);
    if (counterEl) {
        counterEl.textContent = `${question.id} · ${currentIndex + 1} / ${questions.length}`;
    }
    if (blockBadgeEl) {
        blockBadgeEl.textContent = blockMeta?.short?.[lang] || '';
    }
    if (promptEl) {
        promptEl.innerHTML = `<span class="qb-prompt-code">${question.id}.</span> ${question.mcPrompt?.[lang] || ''}`;
    }

    const answerRecord = answersMap.get(question.id);
    const orderedOptions = answerRecord?.shuffledOptions || question.options;
    const hasAnswered = Boolean(answerRecord?.selectedOptionId);

    if (optionsEl) {
        optionsEl.innerHTML = '';
        orderedOptions.forEach((opt, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'qb-option-btn';

            if (hasAnswered) {
                btn.disabled = true;
                if (opt.id === question.correctOptionId) {
                    btn.classList.add('correct');
                } else if (opt.id === answerRecord.selectedOptionId) {
                    btn.classList.add('wrong');
                }
            }

            btn.innerHTML = `
                <span class="qb-option-letter">${OPTION_LETTERS[idx] || ''}</span>
                <span class="qb-option-text">${opt.text?.[lang] || ''}</span>
            `;

            if (!hasAnswered) {
                btn.addEventListener('click', () => onSelectOption(question.id, opt.id));
            }

            optionsEl.appendChild(btn);
        });
    }

    if (justPanelEl) {
        if (hasAnswered) {
            const status = answerRecord.isCorrect ? 'correct' : 'wrong';
            justPanelEl.className = `justification-panel qb-justification-panel is-${status}`;
            justPanelEl.hidden = false;

            if (justStatusEl) {
                justStatusEl.textContent = localizationService.t(
                    answerRecord.isCorrect ? 'justCorrectTitle' : 'justWrongTitle'
                );
            }
            if (justCodeEl) {
                justCodeEl.textContent = question.id;
            }
            if (justTextEl) {
                justTextEl.innerHTML = question.justification?.[lang] || '';
            }
        } else {
            justPanelEl.hidden = true;
            justPanelEl.className = 'justification-panel qb-justification-panel';
        }
    }

    if (prevBtn) prevBtn.disabled = currentIndex <= 0;
    if (nextBtn) nextBtn.disabled = currentIndex >= questions.length - 1;
}
