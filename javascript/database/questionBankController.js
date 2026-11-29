/**
 * Controlador da aba "Banco de Questões" dentro do Banco de Dados:
 * - Gerencia subabas ("essay" | "practice") e filtro por bloco temático
 * - Embaralha a ordem das 4 alternativas com shuffle() a cada nova questão/reinício
 * - Gera o caderno dissertativo limpo para impressão/salvamento em PDF (sem gabarito)
 */

import { state } from '../core/gameState.js';
import { audioService } from '../services/audioService.js';
import { shuffle } from '../utils/random.js';
import {
    populatePrintableSheet,
    renderBlockFilterBar,
    renderEssayWorkbook,
    renderPracticeView,
    renderQuestionBankSubtabs,
} from './questionBankView.js';

class QuestionBankController {
    constructor() {
        this.activeSubtab = 'essay';
        this.activeBlockId = 'all';
        this.isShuffledOrder = false;
        this.isReviewWrongOnly = false;
        this.currentIndex = 0;
        this.practiceOrderIds = [];
        /** @type {Map<string, { selectedOptionId: string | null, isCorrect: boolean, shuffledOptions: Array<any> }>} */
        this.answers = new Map();
    }

    getAllBlocks() {
        return state.questionBank?.blocks || [];
    }

    getAllQuestions() {
        return state.questionBank?.questions || [];
    }

    /**
     * Inicializa/reabre o Banco de Questões preservando o estado ou preparando opções embaralhadas.
     */
    open() {
        if (this.practiceOrderIds.length === 0) {
            this._rebuildPracticeDeck(false);
        }
        this.render();
    }

    /**
     * Alterna entre 'essay' (Caderno Dissertativo) e 'practice' (Prática Interativa).
     * @param {'essay' | 'practice'} subtab
     */
    switchSubtab(subtab) {
        if (subtab !== 'essay' && subtab !== 'practice') return;
        this.activeSubtab = subtab;
        if (subtab === 'practice') {
            this._ensureOptionOrderForCurrent();
        }
        this.render();
    }

    /**
     * Filtra por bloco temático ('all' ou ID do bloco) em ambas as subabas.
     * @param {string} blockId
     */
    setBlockFilter(blockId) {
        this.activeBlockId = blockId || 'all';
        this.isReviewWrongOnly = false;
        this.currentIndex = 0;
        this._rebuildPracticeDeck(false);
        this.render();
    }

    /**
     * Alterna ordem sequencial (Q01..Q40) vs. embaralhada das perguntas na Prática Interativa.
     */
    toggleShuffleOrder() {
        this.isShuffledOrder = !this.isShuffledOrder;
        this.currentIndex = 0;
        this._rebuildPracticeDeck(false);
        this.render();
    }

    /**
     * Reinicia a Prática Interativa limpando respostas e reembaralhando todas as alternativas.
     */
    restartPractice() {
        this.isReviewWrongOnly = false;
        this.currentIndex = 0;
        this._rebuildPracticeDeck(true);
        this.render();
    }

    /**
     * Filtra a prática apenas para refazer as questões erradas (com alternativas reembaralhadas).
     */
    reviewWrongQuestions() {
        const wrongIds = this._getFilteredBaseQuestions()
            .filter((q) => {
                const ans = this.answers.get(q.id);
                return ans?.selectedOptionId && !ans.isCorrect;
            })
            .map((q) => q.id);

        if (wrongIds.length === 0) return;

        wrongIds.forEach((id) => {
            const q = this.getAllQuestions().find((item) => item.id === id);
            if (q) {
                this.answers.set(id, {
                    selectedOptionId: null,
                    isCorrect: false,
                    shuffledOptions: shuffle(q.options),
                });
            }
        });

        this.isReviewWrongOnly = true;
        this.practiceOrderIds = this.isShuffledOrder ? shuffle(wrongIds) : wrongIds;
        this.currentIndex = 0;
        this.render();
    }

    /**
     * Registra a alternativa escolhida na Prática Interativa e exibe a justificativa.
     * @param {string} questionId
     * @param {string} optionId
     */
    selectOption(questionId, optionId) {
        const question = this.getAllQuestions().find((q) => q.id === questionId);
        if (!question) return;

        const existing = this.answers.get(questionId);
        if (existing?.selectedOptionId) return;

        audioService.init();
        const isCorrect = optionId === question.correctOptionId;
        if (isCorrect) {
            audioService.playCorrect();
        } else {
            audioService.playWrong();
        }

        this.answers.set(questionId, {
            selectedOptionId: optionId,
            isCorrect,
            shuffledOptions: existing?.shuffledOptions || shuffle(question.options),
        });

        this.render();
    }

    nextQuestion() {
        const list = this._getActivePracticeQuestions();
        if (this.currentIndex < list.length - 1) {
            this.currentIndex += 1;
            this._ensureOptionOrderForCurrent();
            this.render();
        }
    }

    prevQuestion() {
        if (this.currentIndex > 0) {
            this.currentIndex -= 1;
            this._ensureOptionOrderForCurrent();
            this.render();
        }
    }

    jumpToIndex(index) {
        const list = this._getActivePracticeQuestions();
        if (index >= 0 && index < list.length) {
            this.currentIndex = index;
            this._ensureOptionOrderForCurrent();
            this.render();
        }
    }

    /**
     * Gera o caderno dissertativo (apenas questões abertas filtradas/totais, sem gabarito)
     * e dispara a caixa de impressão/PDF nativa do navegador.
     */
    exportEssayPDF() {
        const blocks = this.getAllBlocks();
        const questions = this._getFilteredBaseQuestions();
        populatePrintableSheet({ blocks, questions });
        window.print();
    }

    _getFilteredBaseQuestions() {
        const all = this.getAllQuestions();
        if (this.activeBlockId === 'all') return all;
        return all.filter((q) => q.blockId === this.activeBlockId);
    }

    _rebuildPracticeDeck(clearAnswers) {
        const base = this._getFilteredBaseQuestions();
        const ids = base.map((q) => q.id);
        this.practiceOrderIds = this.isShuffledOrder ? shuffle(ids) : ids;

        if (clearAnswers) {
            base.forEach((q) => {
                this.answers.set(q.id, {
                    selectedOptionId: null,
                    isCorrect: false,
                    shuffledOptions: shuffle(q.options),
                });
            });
        } else {
            base.forEach((q) => {
                if (!this.answers.has(q.id)) {
                    this.answers.set(q.id, {
                        selectedOptionId: null,
                        isCorrect: false,
                        shuffledOptions: shuffle(q.options),
                    });
                }
            });
        }
    }

    _getActivePracticeQuestions() {
        const byId = new Map(this.getAllQuestions().map((q) => [q.id, q]));
        return this.practiceOrderIds.map((id) => byId.get(id)).filter(Boolean);
    }

    _ensureOptionOrderForCurrent() {
        const list = this._getActivePracticeQuestions();
        const current = list[this.currentIndex];
        if (!current) return;
        if (!this.answers.has(current.id)) {
            this.answers.set(current.id, {
                selectedOptionId: null,
                isCorrect: false,
                shuffledOptions: shuffle(current.options),
            });
        }
    }

    _computeStats(questions) {
        let answered = 0;
        let correct = 0;
        let wrong = 0;

        questions.forEach((q) => {
            const ans = this.answers.get(q.id);
            if (ans?.selectedOptionId) {
                answered += 1;
                if (ans.isCorrect) correct += 1;
                else wrong += 1;
            }
        });

        return { total: questions.length, answered, correct, wrong };
    }

    render() {
        const blocks = this.getAllBlocks();
        const allQuestions = this.getAllQuestions();
        const filteredBase = this._getFilteredBaseQuestions();

        if (this.practiceOrderIds.length === 0 && filteredBase.length > 0) {
            this._rebuildPracticeDeck(false);
        }

        renderQuestionBankSubtabs(this.activeSubtab);
        renderBlockFilterBar({
            blocks,
            activeBlockId: this.activeBlockId,
            totalQuestions: allQuestions.length,
            filteredCount: filteredBase.length,
        });

        renderEssayWorkbook({
            blocks,
            questions: filteredBase,
        });

        const practiceQuestions = this._getActivePracticeQuestions();
        if (this.currentIndex >= practiceQuestions.length) {
            this.currentIndex = Math.max(0, practiceQuestions.length - 1);
        }
        this._ensureOptionOrderForCurrent();

        renderPracticeView({
            questions: practiceQuestions,
            blocks,
            currentIndex: this.currentIndex,
            answersMap: this.answers,
            isShuffled: this.isShuffledOrder,
            isReviewWrongOnly: this.isReviewWrongOnly,
            stats: this._computeStats(practiceQuestions),
            onSelectOption: (qId, optId) => this.selectOption(qId, optId),
            onJumpToIndex: (idx) => this.jumpToIndex(idx),
        });
    }
}

export const questionBankController = new QuestionBankController();
