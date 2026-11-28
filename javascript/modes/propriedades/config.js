/**
 * Configurações padronizadas do modo Propriedades (cobertura total: 20 aminoácidos).
 * Exibe a estrutura química em todas as questões e inclui classificação direta Estrutura → Grupo.
 */

export const PROPRIEDADES_CONFIG = {
    id: 'prop',
    slug: 'propriedades',
    labelKey: 'levelProp',
    perfectAchievement: 'amino_sapiente',
    coverage: 'full',
    totalQuestions: 20,
    maxTime: 20,
    hasJustification: true,
    showStructureImage: true,
    questionTypes: ['image_to_group', 'name_to_group', 'property_to_name', 'group_to_name'],
    badgeStyle: {
        background: 'rgba(0, 184, 148, 0.15)',
        color: '#00B894',
    },
};
