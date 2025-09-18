import { useState, useEffect } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { 
  Shield, 
  User, 
  FileText, 
  Camera, 
  Smartphone, 
  CheckCircle, 
  Clock, 
  XCircle,
  LogOut,
  Upload,
  Eye,
  Download,
  Mail
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '@/utils/api';

interface User {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  status: 'pending' | 'active' | 'suspended';
  role: 'user' | 'admin';
  emailVerified: boolean;
  phoneVerified: boolean;
}

interface Verification {
  id: string;
  status: 'pending' | 'approved' | 'rejected';
  type: 'identity' | 'document' | 'selfie' | 'liveness';
  createdAt: string;
  updatedAt: string;
}

interface Document {
  id: string;
  type: 'rg' | 'cnh' | 'passport';
  side: 'front' | 'back';
  status: 'pending' | 'approved' | 'rejected';
  filename: string;
  uploadedAt: string;
}

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [verifications, setVerifications] = useState<Verification[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const router = useRouter();

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);
      
      // Carregar dados do usuário
      const userResponse = await api.get('/auth/profile');
      setUser(userResponse.data);

      // Carregar verificações
      const verificationsResponse = await api.get('/verification');
      setVerifications(verificationsResponse.data);

      // Carregar documentos
      const documentsResponse = await api.get('/documents');
      setDocuments(documentsResponse.data);

    } catch (error: any) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados do dashboard');
      
      // Se não estiver autenticado, redirecionar para login
      if (error.response?.status === 401) {
        router.push('/login');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
      router.push('/login');
      toast.success('Logout realizado com sucesso');
    } catch (error: any) {
      console.error('Erro no logout:', error);
      toast.error('Erro ao fazer logout');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'text-green-600 bg-green-100';
      case 'pending': return 'text-yellow-600 bg-yellow-100';
      case 'rejected': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return <CheckCircle className="h-4 w-4" />;
      case 'pending': return <Clock className="h-4 w-4" />;
      case 'rejected': return <XCircle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getProgressPercentage = () => {
    const totalSteps = 5;
    let completedSteps = 0;

    // Verificar email verificado
    if (user?.emailVerified) completedSteps++;

    // Verificar documentos enviados
    const hasDocuments = documents.length > 0;
    if (hasDocuments) completedSteps++;

    // Verificar selfie
    const hasSelfie = verifications.some(v => v.type === 'selfie' && v.status === 'approved');
    if (hasSelfie) completedSteps++;

    // Verificar liveness
    const hasLiveness = verifications.some(v => v.type === 'liveness' && v.status === 'approved');
    if (hasLiveness) completedSteps++;

    // Verificar telefone
    if (user?.phoneVerified) completedSteps++;

    return Math.round((completedSteps / totalSteps) * 100);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Carregando dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Dashboard - Verificação de Identidade</title>
        <meta name="description" content="Dashboard do usuário para acompanhar o processo de verificação" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-white shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center">
                <Shield className="h-8 w-8 text-primary-600" />
                <span className="ml-2 text-xl font-bold text-gray-900">
                  VerificaçãoID
                </span>
              </div>
              <div className="flex items-center space-x-4">
                <div className="text-sm text-gray-700">
                  Olá, <span className="font-medium">{user?.fullName}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center text-gray-700 hover:text-red-600 px-3 py-2 rounded-md text-sm font-medium"
                >
                  <LogOut className="h-4 w-4 mr-1" />
                  Sair
                </button>
              </div>
            </div>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Welcome Section */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Bem-vindo ao seu Dashboard
            </h1>
            <p className="text-gray-600">
              Acompanhe o progresso da sua verificação de identidade
            </p>
          </div>

          {/* Progress Section */}
          <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">
                Progresso da Verificação
              </h2>
              <span className="text-2xl font-bold text-primary-600">
                {getProgressPercentage()}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3 mb-4">
              <div 
                className="bg-primary-600 h-3 rounded-full transition-all duration-300"
                style={{ width: `${getProgressPercentage()}%` }}
              ></div>
            </div>
            <p className="text-sm text-gray-600">
              {getProgressPercentage() < 100 
                ? 'Complete todos os passos para finalizar sua verificação'
                : 'Parabéns! Sua verificação está completa'
              }
            </p>
          </div>

          {/* Tabs */}
          <div className="bg-white rounded-lg shadow-sm mb-8">
            <div className="border-b border-gray-200">
              <nav className="-mb-px flex space-x-8 px-6">
                {[
                  { id: 'overview', name: 'Visão Geral', icon: Eye },
                  { id: 'documents', name: 'Documentos', icon: FileText },
                  { id: 'verification', name: 'Verificação', icon: Shield },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center ${
                      activeTab === tab.id
                        ? 'border-primary-500 text-primary-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <tab.icon className="h-4 w-4 mr-2" />
                    {tab.name}
                  </button>
                ))}
              </nav>
            </div>

            <div className="p-6">
              {/* Overview Tab */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {/* Email Status */}
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Email</p>
                          <p className={`text-sm font-semibold ${
                            user?.emailVerified ? 'text-green-600' : 'text-yellow-600'
                          }`}>
                            {user?.emailVerified ? 'Verificado' : 'Pendente'}
                          </p>
                        </div>
                        <Mail className={`h-8 w-8 ${
                          user?.emailVerified ? 'text-green-500' : 'text-yellow-500'
                        }`} />
                      </div>
                    </div>

                    {/* Phone Status */}
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Telefone</p>
                          <p className={`text-sm font-semibold ${
                            user?.phoneVerified ? 'text-green-600' : 'text-yellow-600'
                          }`}>
                            {user?.phoneVerified ? 'Verificado' : 'Pendente'}
                          </p>
                        </div>
                        <Smartphone className={`h-8 w-8 ${
                          user?.phoneVerified ? 'text-green-500' : 'text-yellow-500'
                        }`} />
                      </div>
                    </div>

                    {/* Documents Status */}
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Documentos</p>
                          <p className="text-sm font-semibold text-gray-900">
                            {documents.length} enviados
                          </p>
                        </div>
                        <FileText className="h-8 w-8 text-blue-500" />
                      </div>
                    </div>

                    {/* Overall Status */}
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Status</p>
                          <p className={`text-sm font-semibold capitalize ${
                            user?.status === 'active' ? 'text-green-600' : 
                            user?.status === 'pending' ? 'text-yellow-600' : 'text-red-600'
                          }`}>
                            {user?.status === 'active' ? 'Ativo' : 
                             user?.status === 'pending' ? 'Pendente' : 'Suspenso'}
                          </p>
                        </div>
                        <User className={`h-8 w-8 ${
                          user?.status === 'active' ? 'text-green-500' : 
                          user?.status === 'pending' ? 'text-yellow-500' : 'text-red-500'
                        }`} />
                      </div>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                      Ações Rápidas
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <button className="bg-primary-600 text-white p-4 rounded-lg hover:bg-primary-700 transition-colors flex items-center justify-center">
                        <Upload className="h-5 w-5 mr-2" />
                        Enviar Documentos
                      </button>
                      <button className="bg-green-600 text-white p-4 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center">
                        <Camera className="h-5 w-5 mr-2" />
                        Tirar Selfie
                      </button>
                      <button className="bg-blue-600 text-white p-4 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center">
                        <Smartphone className="h-5 w-5 mr-2" />
                        Verificar Telefone
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Documents Tab */}
              {activeTab === 'documents' && (
                <div>
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-semibold text-gray-900">
                      Meus Documentos
                    </h3>
                    <button className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors flex items-center">
                      <Upload className="h-4 w-4 mr-2" />
                      Novo Upload
                    </button>
                  </div>
                  
                  {documents.length === 0 ? (
                    <div className="text-center py-12">
                      <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600">Nenhum documento enviado ainda</p>
                      <p className="text-sm text-gray-500 mt-2">
                        Envie seus documentos para iniciar a verificação
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {documents.map((doc) => (
                        <div key={doc.id} className="border rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-medium text-gray-900 capitalize">
                              {doc.type} - {doc.side}
                            </h4>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center ${getStatusColor(doc.status)}`}>
                              {getStatusIcon(doc.status)}
                              <span className="ml-1 capitalize">{doc.status}</span>
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mb-2">{doc.filename}</p>
                          <p className="text-xs text-gray-500">
                            Enviado em {new Date(doc.uploadedAt).toLocaleDateString('pt-BR')}
                          </p>
                          <div className="mt-3 flex space-x-2">
                            <button className="text-primary-600 hover:text-primary-700 text-sm flex items-center">
                              <Eye className="h-3 w-3 mr-1" />
                              Visualizar
                            </button>
                            <button className="text-gray-600 hover:text-gray-700 text-sm flex items-center">
                              <Download className="h-3 w-3 mr-1" />
                              Baixar
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Verification Tab */}
              {activeTab === 'verification' && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-6">
                    Histórico de Verificações
                  </h3>
                  
                  {verifications.length === 0 ? (
                    <div className="text-center py-12">
                      <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600">Nenhuma verificação realizada ainda</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {verifications.map((verification) => (
                        <div key={verification.id} className="border rounded-lg p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-medium text-gray-900 capitalize">
                                {verification.type}
                              </h4>
                              <p className="text-sm text-gray-600">
                                Criado em {new Date(verification.createdAt).toLocaleDateString('pt-BR')}
                              </p>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-sm font-medium flex items-center ${getStatusColor(verification.status)}`}>
                              {getStatusIcon(verification.status)}
                              <span className="ml-1 capitalize">{verification.status}</span>
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
