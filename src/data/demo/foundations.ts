import type { Deck } from '@/types/deck'

/**
 * DEMO CONTENT — "Foundations Sampler".
 * Hand-written sample material used to demonstrate the interface in Phase 1.
 * It is not part of the production deck system and will be replaced by
 * ingested decks in a later phase.
 */
export const foundationsDeck: Deck = {
  id: 'demo-foundations',
  title: 'Foundations Sampler',
  shortTitle: 'Foundations',
  description: 'First-year calculus, algorithms and cell biology in one mixed practice deck.',
  examDate: '2027-01-14',
  source: 'demo',
  topics: [
    {
      id: 'calc',
      name: 'Calculus',
      shortName: 'Calculus',
      discipline: 'Mathematics',
      accent: 'ochre',
      emblem: 'tangent',
      summary: 'Limits, derivatives and definite integrals of a single variable.',
    },
    {
      id: 'algo',
      name: 'Algorithms & Data Structures',
      shortName: 'Algorithms',
      discipline: 'Computer Science',
      accent: 'lapis',
      emblem: 'graph',
      summary: 'Complexity, core data structures and classic graph algorithms.',
    },
    {
      id: 'cell',
      name: 'Cell Biology',
      shortName: 'Cell Biology',
      discipline: 'Biology',
      accent: 'moss',
      emblem: 'cell',
      summary: 'Membranes, organelles, energy and the cell cycle.',
    },
  ],
  questions: [
    {
      id: 'calc-1',
      topicId: 'calc',
      difficulty: 'foundational',
      prompt: 'What is the slope of the tangent line to f at x = 2?',
      context: { kind: 'formula', lines: ['f(x) = x³ − 4x'] },
      options: ['8', '0', '12', '4'],
      answerIndex: 0,
      explanation:
        'Differentiate term by term with the power rule: f′(x) = 3x² − 4. The slope of the tangent at x = 2 is f′(2) = 3(4) − 4 = 8.',
      trap: {
        title: 'Evaluating f instead of f′',
        note: 'f(2) = 8 − 8 = 0, which is the height of the curve, not its slope. The tangent slope always comes from the derivative.',
      },
    },
    {
      id: 'calc-2',
      topicId: 'calc',
      difficulty: 'intermediate',
      prompt: 'Evaluate the limit.',
      context: { kind: 'formula', lines: ['lim (x → 0)  sin(3x) / x'] },
      options: ['1', '3', '0', 'The limit does not exist'],
      answerIndex: 1,
      explanation:
        'Rewrite the expression as 3 · sin(3x) / (3x). As x → 0, 3x → 0 too, so sin(3x)/(3x) → 1 and the whole limit is 3 · 1 = 3.',
      trap: {
        title: 'Applying sin(x)/x → 1 blindly',
        note: 'The standard limit needs the same expression inside the sine and in the denominator. Scale the denominator to match before using it.',
      },
    },
    {
      id: 'calc-3',
      topicId: 'calc',
      difficulty: 'foundational',
      prompt: 'Compute the definite integral.',
      context: { kind: 'formula', lines: ['∫₀²  (2x + 1) dx'] },
      options: ['4', '5', '6', '10'],
      answerIndex: 2,
      explanation:
        'An antiderivative of 2x + 1 is x² + x. Evaluate between the bounds: (4 + 2) − (0 + 0) = 6.',
      trap: {
        title: 'Dropping the constant term',
        note: 'Integrating 1 gives x, not 0. Forgetting it produces 4, the most common wrong answer here.',
      },
    },
    {
      id: 'calc-4',
      topicId: 'calc',
      difficulty: 'intermediate',
      prompt: 'Which statement about f(x) = |x| at x = 0 is true?',
      options: [
        'f is differentiable at 0, so it is continuous there',
        'f is neither continuous nor differentiable at 0',
        'f is continuous at 0 but not differentiable there',
        'f is differentiable at 0 with f′(0) = 0',
      ],
      answerIndex: 2,
      explanation:
        'Both one-sided limits of |x| at 0 equal 0 = f(0), so f is continuous. The left derivative is −1 and the right derivative is +1; because they differ, f′(0) does not exist.',
      trap: {
        title: 'Continuity does not imply differentiability',
        note: 'Differentiable ⇒ continuous, but not the reverse. A corner, cusp or vertical tangent breaks differentiability without breaking continuity.',
      },
    },
    {
      id: 'algo-1',
      topicId: 'algo',
      difficulty: 'foundational',
      prompt: 'What is the worst-case time complexity of binary search on a sorted array of n elements?',
      options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'],
      answerIndex: 1,
      explanation:
        'Each comparison halves the remaining search range, so after k steps at most n / 2ᵏ elements remain. The search ends when that reaches 1, after about log₂ n steps.',
      trap: {
        title: 'Forgetting the sorted precondition',
        note: 'Binary search is only O(log n) on data that is already sorted. Sorting first costs O(n log n), which dominates a single lookup.',
      },
    },
    {
      id: 'algo-2',
      topicId: 'algo',
      difficulty: 'intermediate',
      prompt: 'What does this Python program print?',
      context: {
        kind: 'code',
        language: 'python',
        code: 'def tally(items=[]):\n    items.append(1)\n    return len(items)\n\ntally()\ntally()\nprint(tally())',
      },
      options: ['1', '2', '3', 'It raises a TypeError'],
      answerIndex: 2,
      explanation:
        'Default argument values are evaluated once, when the function is defined. Every call without an argument appends to the same list, so the third call sees a list of length 3.',
      trap: {
        title: 'Mutable default arguments',
        note: 'Use items=None and create the list inside the function: if items is None: items = [].',
      },
    },
    {
      id: 'algo-3',
      topicId: 'algo',
      difficulty: 'foundational',
      prompt: 'Which structure offers O(1) average-case lookup by key?',
      options: ['Balanced binary search tree', 'Hash table', 'Sorted array', 'Singly linked list'],
      answerIndex: 1,
      explanation:
        'A hash table maps a key to a bucket in constant time on average. A balanced BST and binary search over a sorted array are O(log n); a linked list is O(n).',
      trap: {
        title: 'Average case is not worst case',
        note: 'With many collisions a hash table degrades to O(n) per lookup. Exams often ask for the worst case on purpose.',
      },
    },
    {
      id: 'algo-4',
      topicId: 'algo',
      difficulty: 'advanced',
      prompt: 'Dijkstra’s algorithm can return incorrect shortest paths when the graph contains…',
      options: ['Cycles', 'Negative edge weights', 'Disconnected components', 'Undirected edges'],
      answerIndex: 1,
      explanation:
        'Dijkstra finalises a vertex as soon as it is popped from the priority queue, assuming no later path can be shorter. A negative edge can make a later path shorter, breaking that assumption. Use Bellman–Ford instead.',
      trap: {
        title: 'Cycles are not the problem',
        note: 'Dijkstra handles cycles with non-negative weights correctly. Only negative weights invalidate its greedy choice.',
      },
    },
    {
      id: 'cell-1',
      topicId: 'cell',
      difficulty: 'foundational',
      prompt: 'Where in the mitochondrion does ATP synthase produce most of the cell’s ATP?',
      options: ['Outer mitochondrial membrane', 'Mitochondrial matrix', 'Inner mitochondrial membrane', 'Intermembrane space'],
      answerIndex: 2,
      explanation:
        'The electron transport chain pumps protons into the intermembrane space. ATP synthase, embedded in the inner membrane, lets them flow back into the matrix and uses that gradient to phosphorylate ADP.',
      trap: {
        title: 'Matrix versus membrane',
        note: 'The Krebs cycle runs in the matrix, but oxidative phosphorylation happens across the inner membrane.',
      },
    },
    {
      id: 'cell-2',
      topicId: 'cell',
      difficulty: 'foundational',
      prompt: 'A red blood cell is placed in a hypertonic salt solution. What happens?',
      options: [
        'Water enters the cell and it swells',
        'Water leaves the cell and it shrinks',
        'Salt enters the cell until it bursts',
        'There is no net movement of water',
      ],
      answerIndex: 1,
      explanation:
        'Hypertonic means the solution has a higher solute concentration than the cytoplasm. Water moves by osmosis toward the higher solute concentration, out of the cell, and the cell shrinks (crenates).',
      trap: {
        title: 'Whose tonicity?',
        note: 'Tonicity describes the solution relative to the cell. Hypertonic surroundings pull water out; hypotonic surroundings push water in.',
      },
    },
    {
      id: 'cell-3',
      topicId: 'cell',
      difficulty: 'foundational',
      prompt: 'During which phase of the cell cycle is DNA replicated?',
      options: ['G₁ phase', 'S phase', 'G₂ phase', 'Mitosis'],
      answerIndex: 1,
      explanation:
        'DNA synthesis happens in S (synthesis) phase of interphase. By the time mitosis begins, each chromosome already consists of two sister chromatids.',
      trap: {
        title: 'Replication is not division',
        note: 'Mitosis separates chromosomes that were copied earlier. No DNA is replicated during mitosis itself.',
      },
    },
    {
      id: 'cell-4',
      topicId: 'cell',
      difficulty: 'intermediate',
      prompt: 'Which organelle modifies, sorts and packages proteins destined for secretion?',
      options: ['Rough endoplasmic reticulum', 'Golgi apparatus', 'Lysosome', 'Free ribosome'],
      answerIndex: 1,
      explanation:
        'Proteins made on the rough ER travel in vesicles to the Golgi apparatus, which adds and trims glycosylation, sorts proteins by destination and packages them into secretory vesicles.',
      trap: {
        title: 'Synthesis versus processing',
        note: 'The rough ER synthesises and folds secretory proteins; the Golgi modifies and ships them. Both are in the pathway, but they do different jobs.',
      },
    },
  ],
  challenges: [
    {
      id: 'ch-two-sum',
      topicId: 'algo',
      title: 'Two-sum in a single pass',
      kind: 'code',
      difficulty: 'foundational',
      estimatedMinutes: 15,
      prompt:
        'Given a list of integers and a target, return the indices of the two numbers that add up to the target. Assume exactly one solution exists, and do not use the same element twice.',
      requirements: ['Run in O(n) time', 'Return indices in ascending order', 'Do not modify the input list'],
      language: 'python',
      starter:
        'def two_sum(nums: list[int], target: int) -> tuple[int, int]:\n    # Your approach here\n    pass\n\n\nprint(two_sum([2, 7, 11, 15], 9))\nprint(two_sum([3, 2, 4], 6))\n',
      hints: [
        'For each number x, the partner you need is target − x.',
        'A dictionary can remember every value you have already seen, along with its index.',
        'Check for the partner before storing the current number, so an element never pairs with itself.',
      ],
      solution:
        'def two_sum(nums: list[int], target: int) -> tuple[int, int]:\n    seen: dict[int, int] = {}\n    for i, x in enumerate(nums):\n        j = seen.get(target - x)\n        if j is not None:\n            return (j, i)\n        seen[x] = i\n    raise ValueError("no solution")\n',
      expected: '(0, 1)\n(1, 2)',
    },
    {
      id: 'ch-cycle',
      topicId: 'algo',
      title: 'Detect a cycle in a linked list',
      kind: 'code',
      difficulty: 'intermediate',
      estimatedMinutes: 20,
      prompt:
        'Write hasCycle(head) that returns true if the singly linked list loops back on itself, and false if it ends in null.',
      requirements: ['Use O(1) extra memory', 'Handle an empty list and a single node'],
      language: 'typescript',
      starter:
        'type ListNode = { value: number; next: ListNode | null }\n\nfunction hasCycle(head: ListNode | null): boolean {\n  // Your approach here\n  return false\n}\n',
      hints: [
        'Storing visited nodes in a Set works, but uses O(n) memory.',
        'Move two pointers through the list at different speeds.',
        'If the fast pointer ever meets the slow pointer, there is a cycle; if it reaches null, there is not.',
      ],
      solution:
        'function hasCycle(head: ListNode | null): boolean {\n  let slow = head\n  let fast = head\n  while (fast !== null && fast.next !== null) {\n    slow = slow!.next\n    fast = fast.next.next\n    if (slow === fast) return true\n  }\n  return false\n}\n',
      expected: 'hasCycle(null)            → false\nhasCycle(1 → 2 → 3)       → false\nhasCycle(1 → 2 → 3 → 2…)  → true',
    },
    {
      id: 'ch-newton',
      topicId: 'calc',
      title: 'Approximate √2 with Newton’s method',
      kind: 'code',
      difficulty: 'intermediate',
      estimatedMinutes: 15,
      prompt:
        'Use Newton’s method on f(x) = x² − 2 to approximate √2. Start from x₀ = 1 and stop when successive estimates differ by less than 10⁻¹⁰.',
      requirements: ['Derive the update rule from f and f′', 'Print each iterate', 'Stop on the tolerance, not a fixed count'],
      language: 'python',
      starter: 'def newton_sqrt2(x0: float = 1.0, tol: float = 1e-10) -> float:\n    # Your approach here\n    pass\n\n\nprint(newton_sqrt2())\n',
      hints: [
        'Newton’s update is xₙ₊₁ = xₙ − f(xₙ) / f′(xₙ).',
        'With f(x) = x² − 2 and f′(x) = 2x, the update simplifies to (xₙ + 2 / xₙ) / 2.',
        'Loop until abs(new − old) < tol, then return the new estimate.',
      ],
      solution:
        'def newton_sqrt2(x0: float = 1.0, tol: float = 1e-10) -> float:\n    x = x0\n    while True:\n        nxt = (x + 2 / x) / 2\n        print(nxt)\n        if abs(nxt - x) < tol:\n            return nxt\n        x = nxt\n',
      expected: '1.5\n1.4166666666666665\n1.4142156862745097\n1.4142135623746899\n1.414213562373095\n1.414213562373095',
    },
    {
      id: 'ch-first-principles',
      topicId: 'calc',
      title: 'Derivative of x² from first principles',
      kind: 'written',
      difficulty: 'foundational',
      estimatedMinutes: 10,
      prompt: 'Using the limit definition of the derivative, show that the derivative of f(x) = x² is 2x.',
      requirements: ['State the definition you use', 'Show every algebraic step', 'Justify the final limit'],
      language: 'notes',
      starter: 'Definition:\n  f′(x) = lim (h→0) [f(x + h) − f(x)] / h\n\nWorking:\n\n',
      hints: [
        'Substitute f(x + h) = (x + h)² into the difference quotient.',
        'Expand: (x + h)² − x² = 2xh + h².',
        'Divide by h before taking the limit; then let h → 0.',
      ],
      solution:
        'f′(x) = lim (h→0) [(x + h)² − x²] / h\n      = lim (h→0) [x² + 2xh + h² − x²] / h\n      = lim (h→0) (2xh + h²) / h\n      = lim (h→0) (2x + h)        (h ≠ 0, so we may cancel)\n      = 2x',
      expected: 'f′(x) = 2x, with the cancellation of h justified because h ≠ 0 inside the limit.',
    },
    {
      id: 'ch-resting-potential',
      topicId: 'cell',
      title: 'Explain the resting membrane potential',
      kind: 'written',
      difficulty: 'advanced',
      estimatedMinutes: 20,
      prompt:
        'Explain how a neuron maintains a resting membrane potential of about −70 mV. Refer to the sodium–potassium pump and to membrane permeability.',
      requirements: ['Name the ion gradients the pump creates', 'Explain why K⁺ leak dominates', 'Say why the inside is negative'],
      language: 'notes',
      starter: 'Key ions:\n\nRole of the Na⁺/K⁺-ATPase:\n\nRole of leak channels:\n\nWhy the result is about −70 mV:\n',
      hints: [
        'The pump moves 3 Na⁺ out and 2 K⁺ in per ATP, building gradients for both ions.',
        'At rest the membrane is far more permeable to K⁺ than to Na⁺, because of K⁺ leak channels.',
        'K⁺ leaving the cell carries positive charge out until the electrical pull balances the concentration gradient.',
      ],
      solution:
        'The Na⁺/K⁺-ATPase pumps 3 Na⁺ out and 2 K⁺ in per ATP, keeping K⁺ high inside and Na⁺ high outside (and contributing a small direct negative charge).\n\nAt rest, K⁺ leak channels make the membrane much more permeable to K⁺ than to Na⁺. K⁺ diffuses out down its concentration gradient, leaving behind negatively charged proteins and phosphates that cannot follow.\n\nThe inside becomes negative until the electrical attraction pulling K⁺ back in nearly balances the outward diffusion. The resting potential (about −70 mV) sits close to K⁺’s equilibrium potential (about −90 mV), pulled slightly positive by a small Na⁺ leak.',
      expected: 'An answer that links pump-created gradients, dominant K⁺ permeability and charge separation to a value near −70 mV.',
    },
  ],
  traps: [
    {
      id: 'trap-derivative-value',
      topicId: 'calc',
      title: 'Height is not slope',
      severity: 'high',
      misconception: 'The tangent slope at x = a is f(a).',
      correction: 'The tangent slope at x = a is f′(a), the value of the derivative.',
      explanation:
        'f(a) locates the point of tangency; f′(a) gives the steepness there. You need both for the tangent line y = f(a) + f′(a)(x − a).',
      relatedQuestionId: 'calc-1',
    },
    {
      id: 'trap-continuity',
      topicId: 'calc',
      title: 'Continuous does not mean differentiable',
      severity: 'critical',
      misconception: 'A function with no breaks in its graph has a derivative everywhere.',
      correction: 'Differentiability implies continuity, but corners and cusps are continuous without a derivative.',
      explanation: '|x| at 0 is the standard counterexample: the left and right derivatives are −1 and +1, so no single slope exists.',
      relatedQuestionId: 'calc-4',
    },
    {
      id: 'trap-mutable-default',
      topicId: 'algo',
      title: 'Python default arguments persist',
      severity: 'high',
      misconception: 'A default list argument is a fresh empty list on every call.',
      correction: 'Default values are evaluated once, at definition time, and shared by every call.',
      explanation: 'Use None as the default and create the list inside the function body.',
      relatedQuestionId: 'algo-2',
    },
    {
      id: 'trap-dijkstra',
      topicId: 'algo',
      title: 'Dijkstra and negative weights',
      severity: 'critical',
      misconception: 'Dijkstra fails on graphs with cycles.',
      correction: 'Dijkstra fails on negative edge weights; cycles with non-negative weights are fine.',
      explanation: 'Once a vertex is settled, Dijkstra never revisits it. A negative edge discovered later could have produced a shorter path.',
      relatedQuestionId: 'algo-4',
    },
    {
      id: 'trap-tonicity',
      topicId: 'cell',
      title: 'Tonicity is about the solution',
      severity: 'moderate',
      misconception: 'A hypertonic cell gains water.',
      correction: 'A cell in a hypertonic solution loses water; the term describes the surroundings.',
      explanation: 'Water follows solute by osmosis. More solute outside means water leaves the cell.',
      relatedQuestionId: 'cell-2',
    },
    {
      id: 'trap-atp-site',
      topicId: 'cell',
      title: 'Where ATP is really made',
      severity: 'high',
      misconception: 'Most ATP is made in the mitochondrial matrix by the Krebs cycle.',
      correction: 'Most ATP comes from ATP synthase in the inner membrane, driven by the proton gradient.',
      explanation: 'The Krebs cycle yields only 2 ATP (or GTP) per glucose directly; its main output is NADH and FADH₂ for the electron transport chain.',
      relatedQuestionId: 'cell-1',
    },
  ],
}
