import type { Deck } from '@/types/deck'

/**
 * DEMO CONTENT — "Economics & Statistics Midterm".
 * A second, smaller sample deck that proves the interface is subject-agnostic.
 * It intentionally ships without challenges so the Challenge Lab empty state
 * can be seen.
 */
export const economicsDeck: Deck = {
  id: 'demo-econ-stats',
  title: 'Economics & Statistics Midterm',
  shortTitle: 'Econ & Stats',
  description: 'Introductory microeconomics and inferential statistics for a second-year midterm.',
  examDate: '2027-02-03',
  source: 'demo',
  topics: [
    {
      id: 'micro',
      name: 'Microeconomics',
      shortName: 'Microeconomics',
      discipline: 'Economics',
      accent: 'rosewood',
      emblem: 'market',
      summary: 'Markets, elasticity, price controls and firm behaviour.',
    },
    {
      id: 'stats',
      name: 'Inferential Statistics',
      shortName: 'Statistics',
      discipline: 'Statistics',
      accent: 'teal',
      emblem: 'distribution',
      summary: 'Distributions, hypothesis tests and correlation.',
    },
  ],
  questions: [
    {
      id: 'micro-1',
      topicId: 'micro',
      difficulty: 'foundational',
      prompt: 'A government sets a binding price ceiling below the equilibrium price. What is the immediate result?',
      options: ['A surplus of the good', 'A shortage of the good', 'No change in quantity traded', 'An increase in supply'],
      answerIndex: 1,
      explanation:
        'At the lower legal price, quantity demanded rises and quantity supplied falls. Demand exceeds supply, so there is a shortage, and the quantity actually traded falls to the quantity supplied.',
      trap: {
        title: 'Ceilings sit below, floors sit above',
        note: 'A ceiling only binds when it is below equilibrium. A ceiling set above equilibrium changes nothing.',
      },
    },
    {
      id: 'micro-2',
      topicId: 'micro',
      difficulty: 'intermediate',
      prompt: 'Price elasticity of demand for a good is −2. If its price rises by 5%, quantity demanded changes by about…',
      options: ['−2.5%', '−10%', '+10%', '−0.4%'],
      answerIndex: 1,
      explanation: 'Elasticity = %ΔQ / %ΔP, so %ΔQ = −2 × 5% = −10%. Demand is elastic, so revenue falls when price rises.',
      trap: {
        title: 'Dividing instead of multiplying',
        note: 'Rearrange the definition before substituting: %ΔQ = elasticity × %ΔP.',
      },
    },
    {
      id: 'micro-3',
      topicId: 'micro',
      difficulty: 'intermediate',
      prompt: 'A firm in a perfectly competitive market maximises profit by producing where…',
      options: ['Price equals average total cost', 'Price equals marginal cost', 'Total revenue is at its maximum', 'Average variable cost is at its minimum'],
      answerIndex: 1,
      explanation:
        'Profit is maximised where marginal revenue equals marginal cost. A price-taking firm’s marginal revenue is the market price, so the rule becomes P = MC (on the rising part of the MC curve).',
      trap: {
        title: 'Revenue is not profit',
        note: 'Maximising total revenue ignores costs. The profit-maximising output is usually lower than the revenue-maximising one.',
      },
    },
    {
      id: 'stats-1',
      topicId: 'stats',
      difficulty: 'intermediate',
      prompt: 'A test returns p = 0.03. Which interpretation is correct?',
      options: [
        'There is a 3% chance the null hypothesis is true',
        'There is a 97% chance the alternative hypothesis is true',
        'If the null were true, data at least this extreme would occur about 3% of the time',
        'The effect size is 0.03',
      ],
      answerIndex: 2,
      explanation:
        'A p-value is computed assuming the null hypothesis is true. It is the probability of results at least as extreme as those observed under that assumption, not the probability that any hypothesis is true.',
      trap: {
        title: 'p is not P(H₀ is true)',
        note: 'The p-value conditions on H₀. Turning it into a probability about H₀ needs Bayesian reasoning and a prior.',
      },
    },
    {
      id: 'stats-2',
      topicId: 'stats',
      difficulty: 'foundational',
      prompt: 'Exam scores are normally distributed with mean 50 and standard deviation 10. About what share of scores fall between 40 and 60?',
      context: { kind: 'formula', lines: ['X ~ N(μ = 50, σ = 10)'] },
      options: ['50%', '68%', '95%', '99.7%'],
      answerIndex: 1,
      explanation: '40 and 60 are one standard deviation either side of the mean. By the empirical rule, about 68% of a normal distribution lies within ±1σ.',
      trap: {
        title: 'Mixing up the 68–95–99.7 rule',
        note: '±1σ covers 68%, ±2σ covers 95%, ±3σ covers 99.7%. Count the standard deviations before choosing.',
      },
    },
    {
      id: 'stats-3',
      topicId: 'stats',
      difficulty: 'foundational',
      prompt: 'Across a summer, daily ice-cream sales and drownings have a correlation of r = 0.9. What can you conclude?',
      options: [
        'Ice-cream sales cause drownings',
        'There is a strong positive linear association',
        '90% of drownings are explained by ice-cream sales',
        'The relationship is not statistically meaningful',
      ],
      answerIndex: 1,
      explanation:
        'r = 0.9 indicates a strong positive linear association. It says nothing about cause: both variables rise with hot weather, a likely confounder. The share of variance explained would be r² = 0.81, not 0.9.',
      trap: {
        title: 'Correlation, causation and r²',
        note: 'A confounder can drive both variables. And variance explained is r², not r.',
      },
    },
  ],
  challenges: [],
  traps: [
    {
      id: 'trap-p-value',
      topicId: 'stats',
      title: 'What a p-value is not',
      severity: 'critical',
      misconception: 'p = 0.03 means a 3% chance the null hypothesis is true.',
      correction: 'p = 0.03 means data this extreme would appear 3% of the time if the null were true.',
      explanation: 'The p-value is a statement about the data given H₀, never about H₀ given the data.',
      relatedQuestionId: 'stats-1',
    },
    {
      id: 'trap-r-squared',
      topicId: 'stats',
      title: 'r is not variance explained',
      severity: 'moderate',
      misconception: 'r = 0.9 means 90% of the variation is explained.',
      correction: 'The share of variance explained by a linear fit is r² = 0.81.',
      explanation: 'Square the correlation coefficient before talking about explained variance.',
      relatedQuestionId: 'stats-3',
    },
    {
      id: 'trap-price-ceiling',
      topicId: 'micro',
      title: 'Which side of equilibrium binds',
      severity: 'high',
      misconception: 'Any price ceiling creates a shortage.',
      correction: 'Only a ceiling below the equilibrium price binds and creates a shortage.',
      explanation: 'A ceiling above equilibrium is never reached, so the market clears as usual.',
      relatedQuestionId: 'micro-1',
    },
  ],
}
