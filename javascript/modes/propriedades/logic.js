/**
 * Regras e geração de perguntas do modo Propriedades com cobertura total (20/20 aminoácidos)
 * e exibição da estrutura química para análise visual dos grupos R.
 */

import { generateFullCoveragePool } from '../../core/questionEngine.js';
import { PROPRIEDADES_CONFIG } from './config.js';

/**
 * Gera 20 questões únicas (1 por aminoácido) balanceando os 4 tipos de propriedades químicas
 * (5 questões de cada tipo), exibindo a estrutura química em todas as rodadas.
 * @param {Array<any>} aminoAcids
 */
export function createPropriedadesPool(aminoAcids) {
    return generateFullCoveragePool(aminoAcids, {
        allowedTypes: PROPRIEDADES_CONFIG.questionTypes,
        forceShowImage: PROPRIEDADES_CONFIG.showStructureImage,
    });
}
