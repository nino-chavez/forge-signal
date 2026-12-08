/**
 * Deck/Slide Template Structure
 */

export interface Slide {
  title: string;
  content: string[];
  type: 'title' | 'content' | 'section' | 'conclusion';
}

export interface DeckStructure {
  title: string;
  subtitle?: string;
  slides: Slide[];
}

export const DECK_TEMPLATE: DeckStructure = {
  title: '',
  subtitle: '',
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
};

export function parseDeckFromMarkdown(markdown: string): DeckStructure {
  const lines = markdown.split('\n');
  const slides: Slide[] = [];
  let currentSlide: Slide | null = null;
  
  for (const line of lines) {
    // Check for slide title (## or ###)
    if (line.match(/^#{2,3}\s+(.+)$/)) {
      if (currentSlide) {
        slides.push(currentSlide);
      }
      const title = line.replace(/^#{2,3}\s+/, '').trim();
      currentSlide = {
        title,
        content: [],
        type: slides.length === 0 ? 'title' : 'content',
      };
    } else if (line.trim() && currentSlide) {
      // Content line
      if (line.trim().startsWith('- ')) {
        currentSlide.content.push(line.trim().substring(2));
      } else if (line.trim().startsWith('* ')) {
        currentSlide.content.push(line.trim().substring(2));
      } else if (line.trim()) {
        currentSlide.content.push(line.trim());
      }
    }
  }
  
  if (currentSlide) {
    slides.push(currentSlide);
  }
  
  return {
    title: slides[0]?.title || '',
    slides: slides, // Include all slides including title slide
  };
}
