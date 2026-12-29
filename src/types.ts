export interface SubjectGrade {
  rapor: {
    s7?: number;
    s8?: number;
    s9: number;
    s10: number;
    s11: number;
    s12?: number;
  };
  us: number;
}

export interface CustomSubject {
  key: string;
  label: string;
  isMulok: boolean;
}

export interface Student {
  id?: string;
  name: string;
  birthPlace: string;
  birthDate: string;
  parentName?: string;
  nisn: string;
  nipd?: string;
  gender?: string;
  verval?: string;
  examNumber?: string;
  diplomaNumber?: string;
  sklNumber?: string;
  graduated: 'LULUS' | 'TIDAK LULUS';
  tkaLiterasi?: number;
  tkaNumerasi?: number;
  isDraft?: boolean;
  grades: {
    pabp: SubjectGrade;
    pancasila: SubjectGrade;
    indonesia: SubjectGrade;
    matematika: SubjectGrade;
    ipas: SubjectGrade;
    pjok: SubjectGrade;
    seni: SubjectGrade;
    inggris: SubjectGrade;
    mulok: SubjectGrade;
    [key: string]: SubjectGrade;
  };
  createdAt?: any;
  updatedAt?: any;
}

export interface SchoolConfig {
  kabupaten: string;
  dinas: string;
  schoolName: string;
  semesterScheme?: '7-11' | '7-12' | '9-12';
  kecamatan: string;
  zipCode: string;
  address: string;
  nss: string;
  npsn: string;
  email: string;
  logoUrl: string;
  stampUrl?: string;
  signatureUrl?: string;
  headerSettings?: {
    fontSizeKab: number;
    fontSizeDinas: number;
    fontSizeSchool: number;
    fontSizeAddress: number;
    fontFamily: string;
    alignment: 'left' | 'center';
    logoSize: number;
  };
  fullHeaderUrl?: string;
  envelopeHeaderUrl?: string;
  useFullHeaderImage?: boolean;
  useEnvelopeHeaderImage?: boolean;
  principalName: string;
  principalNip: string;
  customSubjects?: CustomSubject[];
  signatureSpace?: number;
}

export interface GoodConductConfig {
  layout: {
    fontSize: number;
    fontFamily: string;
    showGrades: boolean;
    useColor: boolean;
    showQrCode?: boolean;
    logoPosition?: 'left' | 'right' | 'center';
    margins?: {
      top: number;
      right: number;
      bottom: number;
      left: number;
    };
  };
  content: {
    letterNumber: string;
    openingText: string;
    closingText: string;
    place: string;
    date: string;
  };
}

export interface GraduationConfig {
  skNumber: string;
  sklNumber?: string;
  skDate: string;
  sklDate: string;
  academicYear: string;
  weighting?: {
    rapor: number;
    us: number;
  };
  layout?: {
    fontSize: number;
    showGrades: boolean;
    useColor: boolean;
    paperSize: 'A4' | 'F4';
    orientation: 'portrait' | 'landscape';
    logoPosition?: 'left' | 'right' | 'center';
    margins: {
      top: number;
      right: number;
      bottom: number;
      left: number;
    };
    fontFamily: string;
    lineHeight: number;
    showQrCode?: boolean;
    signatureSpace?: number;
  };
}

export interface TranscriptConfig {
  skNumber: string;
  transcriptDate: string;
  location: string;
  weighting?: {
    rapor: number;
    us: number;
  };
  layout?: {
    fontSize: number;
    useColor: boolean;
    paperSize: 'A4' | 'F4';
    orientation: 'portrait' | 'landscape';
    logoPosition?: 'left' | 'right' | 'center';
    margins: {
      top: number;
      right: number;
      bottom: number;
      left: number;
    };
    fontFamily: string;
    showQrCode?: boolean;
    signatureSpace?: number;
  };
}

export interface EnvelopeConfig {
  layout: {
    paperSize: string; // e.g. [230, 110]
    orientation: 'portrait' | 'landscape';
    margins: { top: number; right: number; bottom: number; left: number };
    fontSize: number;
    fontFamily: string;
    useColor: boolean;
    showLogo: boolean;
    logoPosition?: 'left' | 'right' | 'center';
    fullHeaderHeight: number;
    logoSize: number;
    headerMarginTop?: number;
    headerMarginBottom?: number;
    headerMarginLeft?: number;
    headerWidthPercent?: number;
  };
  recipient: {
    paddingLeft: number;
    paddingTop: number;
    fontSize: number;
  };
}

export interface SKDecisionConfig {
  letterNumber: string;
  academicYear: string;
  decisionPlace: string;
  decisionDate: string;
  plenoDate: string;
  classLevel: string;
  layout: {
    fontSize: number;
    fontFamily: string;
    paperSize: 'A4' | 'F4' | 'Letter';
    orientation: 'portrait' | 'landscape';
    logoPosition?: 'left' | 'right' | 'center';
    margins: {
      top: number;
      right: number;
      bottom: number;
      left: number;
    };
    lineHeight?: number;
    showQrCode?: boolean;
    useColor?: boolean;
  };
  menimbangList: string[];
  mengingatList: string[];
}

export interface SKNRConfig {
  letterNumber: string;
  letterDate: string;
  placeName: string;
  layout: {
    fontSize: number;
    fontFamily: string;
    paperSize: 'A4' | 'F4' | 'Letter';
    orientation: 'portrait' | 'landscape';
    logoPosition?: 'left' | 'right' | 'center';
    margins: {
      top: number;
      right: number;
      bottom: number;
      left: number;
    };
    useColor?: boolean;
    showQrCode?: boolean;
  };
}

export interface SKNPDConfig {
  letterNumber: string;
  letterDate: string;
  placeName: string;
  layout: {
    fontSize: number;
    fontFamily: string;
    paperSize: 'A4' | 'F4' | 'Letter';
    orientation: 'portrait' | 'landscape';
    logoPosition?: 'left' | 'right' | 'center';
    margins: {
      top: number;
      right: number;
      bottom: number;
      left: number;
    };
    useColor?: boolean;
    showQrCode?: boolean;
  };
}

export interface ActivityLog {
  id?: string;
  timestamp: string;
  action: string;
  category: 'print' | 'student';
  title: string;
  details?: string;
  actor: {
    uid: string;
    email: string;
    name: string;
  };
}

