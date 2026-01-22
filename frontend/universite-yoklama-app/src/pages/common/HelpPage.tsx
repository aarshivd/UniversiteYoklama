import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  HelpCircle,
  BookOpen,
  MessageCircle,
  Mail,
  Phone,
  ChevronRight,
  QrCode,
  Calendar,
  FileText,
  Shield,
  Users,
  PlayCircle,
  CheckSquare,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { getDashboardPath } from '@/utils/formatters';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

interface FAQItemProps {
  question: string;
  answer: string;
}

function FAQItem({ question, answer }: FAQItemProps) {
  return (
    <details className="group">
      <summary className="flex items-center justify-between cursor-pointer py-4 border-b border-mtu-gray-100 dark:border-mtu-navy-700">
        <span className="font-medium text-mtu-navy-900 dark:text-white">{question}</span>
        <ChevronRight className="h-5 w-5 text-mtu-gray-400 transition-transform group-open:rotate-90" />
      </summary>
      <p className="py-4 text-mtu-gray-600 dark:text-mtu-gray-300">{answer}</p>
    </details>
  );
}

interface QuickLinkProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  to: string;
}

function QuickLink({ icon, title, description, to }: QuickLinkProps) {
  return (
    <Link
      to={to}
      className="flex items-center gap-4 p-4 bg-white dark:bg-mtu-navy-800 rounded-xl border border-mtu-gray-200 dark:border-mtu-navy-700 hover:border-mtu-turquoise-500 dark:hover:border-mtu-turquoise-500 transition-colors"
    >
      <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-mtu-turquoise-50 dark:bg-mtu-turquoise-900/30 flex items-center justify-center">
        {icon}
      </div>
      <div className="flex-1">
        <p className="font-medium text-mtu-navy-900 dark:text-white">{title}</p>
        <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{description}</p>
      </div>
      <ChevronRight className="h-5 w-5 text-mtu-gray-400" />
    </Link>
  );
}

const faqs: FAQItemProps[] = [
  {
    question: 'QR kod ile yoklama nasıl alınır?',
    answer: 'Öğretmeniniz derste bir QR kod gösterecektir. Telefonunuzdan QR tarayıcı sayfasına giderek kodu tarayın. Yoklama otomatik olarak kaydedilecektir.',
  },
  {
    question: 'Devamsızlık hakkım ne kadar?',
    answer: 'Her ders için %30 devamsızlık hakkınız bulunmaktadır. Bu limiti aşmanız durumunda dersten başarısız sayılırsınız.',
  },
  {
    question: 'Mazeret dilekçesi nasıl verilir?',
    answer: 'Mazeret menüsünden yeni mazeret oluşturabilirsiniz. Belgenizi yükleyin ve detayları girin. Yönetici onayından sonra devamsızlığınız mazeret olarak işaretlenecektir.',
  },
  {
    question: 'Şifremi unuttum, ne yapmalıyım?',
    answer: 'Giriş sayfasındaki "Şifremi Unuttum" bağlantısına tıklayın. E-posta adresinize şifre sıfırlama linki gönderilecektir.',
  },
  {
    question: 'Cihaz değişikliği nasıl yapılır?',
    answer: 'Güvenlik nedeniyle yoklama sadece kayıtlı cihazınızdan alınabilir. Cihaz değiştirmek için yöneticiye başvurun.',
  },
];

export default function HelpPage() {
  const { user } = useAuth();

  // Rol bazlı quick links
  const quickLinks = useMemo(() => {
    const userType = user?.userType;
    const dashboardPath = getDashboardPath(userType || 'Student');

    const baseLinks = [
      {
        icon: <Shield className="h-6 w-6 text-mtu-turquoise-500" />,
        title: 'Güvenlik Ayarları',
        description: 'Hesap güvenlik ayarları',
        to: '/settings',
      },
    ];

    if (userType === 'Student') {
      return [
        {
          icon: <QrCode className="h-6 w-6 text-mtu-turquoise-500" />,
          title: 'QR Kod Tarama',
          description: 'Yoklama için QR kod tara',
          to: '/student/qr-scanner',
        },
        {
          icon: <Calendar className="h-6 w-6 text-mtu-turquoise-500" />,
          title: 'Derslerim',
          description: 'Kayıtlı dersleriniz',
          to: '/student/courses',
        },
        {
          icon: <FileText className="h-6 w-6 text-mtu-turquoise-500" />,
          title: 'Mazeret Başvurusu',
          description: 'Mazeret dilekçesi oluştur',
          to: '/student/excuses',
        },
        ...baseLinks,
      ];
    }

    if (userType === 'Teacher') {
      return [
        {
          icon: <PlayCircle className="h-6 w-6 text-mtu-turquoise-500" />,
          title: 'Oturum Başlat',
          description: 'Yoklama oturumu başlat',
          to: '/teacher/start-session',
        },
        {
          icon: <Calendar className="h-6 w-6 text-mtu-turquoise-500" />,
          title: 'Derslerim',
          description: 'Verdiğiniz dersler',
          to: '/teacher/courses',
        },
        {
          icon: <CheckSquare className="h-6 w-6 text-mtu-turquoise-500" />,
          title: 'Mazeret Onayları',
          description: 'Bekleyen mazeret başvuruları',
          to: '/teacher/excuses',
        },
        ...baseLinks,
      ];
    }

    // Admin, SuperAdmin, AlfaAdmin için
    return [
      {
        icon: <Users className="h-6 w-6 text-mtu-turquoise-500" />,
        title: 'Dashboard',
        description: 'Yönetim paneli',
        to: dashboardPath,
      },
      ...baseLinks,
    ];
  }, [user?.userType]);

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="max-w-4xl mx-auto space-y-8"
    >
      {/* Header */}
      <motion.div variants={itemVariants}>
        <div className="flex items-center gap-3 mb-2">
          <HelpCircle className="h-8 w-8 text-mtu-turquoise-500" />
          <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white">Yardım Merkezi</h1>
        </div>
        <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
          Sıkça sorulan sorular ve destek bilgileri
        </p>
      </motion.div>

      {/* Quick Links */}
      <motion.div variants={itemVariants}>
        <h2 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-4">
          Hızlı Erişim
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {quickLinks.map((link, index) => (
            <QuickLink key={index} {...link} />
          ))}
        </div>
      </motion.div>

      {/* FAQ */}
      <motion.div variants={itemVariants}>
        <div className="bg-white dark:bg-mtu-navy-800 rounded-xl border border-mtu-gray-200 dark:border-mtu-navy-700 p-6">
          <div className="flex items-center gap-3 mb-6">
            <BookOpen className="h-6 w-6 text-mtu-turquoise-500" />
            <h2 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">
              Sıkça Sorulan Sorular
            </h2>
          </div>
          <div>
            {faqs.map((faq, index) => (
              <FAQItem key={index} {...faq} />
            ))}
          </div>
        </div>
      </motion.div>

      {/* Contact */}
      <motion.div variants={itemVariants}>
        <div className="bg-gradient-to-br from-mtu-turquoise-500 to-mtu-navy-600 rounded-xl p-6 text-white">
          <div className="flex items-center gap-3 mb-4">
            <MessageCircle className="h-6 w-6" />
            <h2 className="text-lg font-semibold">Destek İletişim</h2>
          </div>
          <p className="text-white/80 mb-6">
            Sorularınız için bize ulaşabilirsiniz
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5" />
              <span>destek@universite.edu.tr</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="h-5 w-5" />
              <span>+90 (XXX) XXX XX XX</span>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
