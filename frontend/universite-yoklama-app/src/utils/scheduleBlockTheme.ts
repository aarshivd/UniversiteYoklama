

export type ScheduleBlockType =
  | 'theoretical'
  | 'practical'
  | 'exam-midterm'
  | 'exam-final'
  | 'exam-makeup';

export const blockGradient: Record<ScheduleBlockType, string> = {
  theoretical: 'bg-gradient-to-br from-mtu-turquoise-500/95 to-mtu-navy-700/95',
  practical: 'bg-gradient-to-br from-mtu-orange-500/95 to-mtu-orange-600/95',
  'exam-midterm': 'bg-gradient-to-br from-mtu-turquoise-400/95 to-mtu-turquoise-600/95',
  'exam-final': 'bg-gradient-to-br from-mtu-navy-600/95 to-mtu-navy-800/95',
  'exam-makeup': 'bg-gradient-to-br from-mtu-gold-400/95 to-mtu-gold-600/95',
};

export const blockTypeBadge: Record<ScheduleBlockType, string> = {
  theoretical: 'T',
  practical: 'U',
  'exam-midterm': 'V',
  'exam-final': 'F',
  'exam-makeup': 'B',
};

export const blockTypeLabel: Record<ScheduleBlockType, string> = {
  theoretical: 'Teorik',
  practical: 'Uygulama',
  'exam-midterm': 'Vize',
  'exam-final': 'Final',
  'exam-makeup': 'Bütünleme',
};

export const blockRing: Record<ScheduleBlockType, string> = {
  theoretical: 'ring-mtu-turquoise-300/40',
  practical: 'ring-mtu-orange-300/40',
  'exam-midterm': 'ring-mtu-turquoise-300/40',
  'exam-final': 'ring-mtu-navy-400/40',
  'exam-makeup': 'ring-mtu-gold-300/40',
};


export const SCHEDULE_BLOCK_HEIGHT_PX = 96;


export const SCHEDULE_BLOCK_GAP_PX = 4;

