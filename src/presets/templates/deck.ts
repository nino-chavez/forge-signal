import type { TemplateDefinition } from '../../core/registries/types.js';

export const deckTemplate: TemplateDefinition = {
  id: 'deck',
  name: 'Strategic Deck',
  description: 'Optional starter sections for a recommendation-led deck; omit or reorder sections to fit the reader and delivery format',
  forContentTypes: ['deck', 'tech-deck'],
  structure: {
    slides: [
      {
        title: '',
        content: [],
        type: 'title',
      },
      {
        title: 'The Point',
        content: [
          'State the governing point or recommendation',
          'Name the reader decision or job',
          'Use only the slides this argument needs',
        ],
        type: 'section',
      },
      {
        title: 'The Context',
        content: [
          'Give only the context the point depends on',
          'Name the current state and relevant boundary',
          'Keep status and authorization explicit',
        ],
        type: 'content',
      },
      {
        title: 'The Evidence',
        content: [
          'Put sourced evidence beside the claim it supports',
          'Label invented examples, quotes, and numbers on this slide',
          'Use first person only when the source assigns the experience to the author',
        ],
        type: 'content',
      },
      {
        title: 'The Explanation',
        content: [
          'Explain cause, sequence, or trade-offs only when they help the reader',
          'State accepted conclusions directly',
          'Label assumptions, estimates, and unresolved choices',
        ],
        type: 'content',
      },
      {
        title: 'The Recommendations',
        content: [
          'Name the actual recommendation or next action',
          'Keep the material trade-off with the recommendation',
          'State what would change the recommendation',
        ],
        type: 'content',
      },
      {
        title: 'The Decision',
        content: [
          'Name the decision, owner, or next action',
          'List only unresolved choices that affect it',
          'For live slides, keep one visible message; for self-reading slides, include the evidence and qualifications needed without a speaker',
        ],
        type: 'conclusion',
      },
    ],
  },
};
