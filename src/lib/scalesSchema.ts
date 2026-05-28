export interface ScaleQuestion {
  id: string;
  text: string;
  options: { value: number; label: string }[];
}

export interface ScaleSchema {
  id: string;
  name: string;
  description: string;
  questions: ScaleQuestion[];
}

const standardOptions = [
  { value: 0, label: 'Not at all' },
  { value: 1, label: 'Just a little' },
  { value: 2, label: 'Quite a bit' },
  { value: 3, label: 'Very much' },
];

export const scales: Record<string, ScaleSchema> = {
  'snap-iv': {
    id: 'snap-iv',
    name: 'SNAP-IV Rating Scale',
    description: 'Used to assess Attention-Deficit/Hyperactivity Disorder (ADHD) and Oppositional Defiant Disorder (ODD) symptoms.',
    questions: [
      { id: 'q1', text: 'Often fails to give close attention to details or makes careless mistakes in schoolwork or tasks.', options: standardOptions },
      { id: 'q2', text: 'Often has difficulty sustaining attention in tasks or play activities.', options: standardOptions },
      { id: 'q3', text: 'Often does not seem to listen when spoken to directly.', options: standardOptions },
      { id: 'q4', text: 'Often does not follow through on instructions and fails to finish schoolwork, chores, or duties.', options: standardOptions },
      { id: 'q5', text: 'Often has difficulty organizing tasks and activities.', options: standardOptions },
      // Truncated for brevity while providing realistic UX.
    ]
  },
  'conners': {
    id: 'conners',
    name: 'Conners Rating Scale (Short)',
    description: 'Measures behavioral issues, including hyperactivity and problems with executive functioning.',
    questions: [
      { id: 'c1', text: 'Inattentive, easily distracted', options: standardOptions },
      { id: 'c2', text: 'Angry and resentful', options: standardOptions },
      { id: 'c3', text: 'Difficulty doing or completing homework', options: standardOptions },
      { id: 'c4', text: 'Is always "on the go" or acts as if driven by a motor', options: standardOptions },
    ]
  }
};
