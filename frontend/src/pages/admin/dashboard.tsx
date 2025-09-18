import { useState, useEffect } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { 
  Shield, 
  Users, 
  FileText, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Eye,
  UserCheck,
  UserX,
  AlertTriangle,
  TrendingUp,
  Activity,
  LogOut,
  Settings,
  Search,
  Filter,
  Download
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '@/utils/api';

interface DashboardStats {
  totalUsers: number;
  pendingVerifications: number;
  pendingDocuments: number;
  approvedToday: number;
  rejectedToday: number;
  totalVerifications: number;
}

interface PendingVerification {
  id: string;
  userId: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
  };
  status: 'pending' | 'under_review' | 'approved' | 'rejected';
  type: 'identity' | 'document' | 'selfie' | 'liveness';
  createdAt: string;
  updatedAt: string;
}

interface PendingDocument {
  id: string;
  userId: string;
  user: {
    id: string;
    fullName: string;
    email: string;
  };
  type: 'rg' | 'cnh' | 'passport';
  side: 'front' | 'back';
  status: 'pending' | 'approved' | 'rejected';
  filename: string;
  uploadedAt: string;
}

interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  status: 'pending' | 'active' | 'suspended' | 'verified';
  role: 'user' | 'admin' | 'reviewer';
  createdAt: string;
  lastLoginAt?: string;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [pendingVerifications, setPendingVerifications] = useState<PendingVerification[]>([]);
  const [pendingDocuments, setPendingDocuments] = useState<PendingDocument[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedVerification, setSelectedVerification] = useState<PendingVerification | null>(null);
  const [selectedDocument, setSelectedDocument] = useState<PendingDocument | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const router = useRouter();

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);
      
      // Carregar estatísticas
      const statsResponse = await api.get('/admin/dashboard');
      setStats(statsResponse.data);

      // Carregar verificações pendentes
      const verificationsResponse = await api.get('/admin/pending-verifications');
      setPendingVerifications(verificationsResponse.data);

      // Carregar documentos pendentes
      const documentsResponse = await api.get('/admin/pending-documents');
      setPendingDocuments(documentsResponse.data);

      // Carregar usuários
      const usersResponse = await api.get('/admin/users');
      setUsers(usersResponse.data);

    } catch (error: any) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados do dashboard');
      
      if (error.response?.status === 401 || error.response?.status === 403) {
        toast.error('Acesso negado. Apenas administradores podem acessar esta página.');
        router.push('/dashboard');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleReviewVerification = async (verificationId: string, approved: boolean) => {
    try {
      await api.post(`/admin/verifications/${verificationId}/review`, {
        approved,
        notes: reviewNotes,
        rejectionReason: !approved ? rejectionReason : undefined,
      });

      toast.success(`Verificação ${approved ? 'aprovada' : 'rejeitada'} com sucesso`);
      setSelectedVerification(null);
      setReviewNotes('');
      setRejectionReason('');
      loadDashboardData();
    } catch (error: any) {
      console.error('Erro ao revisar verificação:', error);
      toast.error('Erro ao revisar verificação');
    }
  };

  const handleReviewDocument = async (documentId: string, approved: boolean) => {
    try {
      await api.post(`/admin/documents/${documentId}/review`, {
        approved,
        notes: reviewNotes,
        rejectionReason: !approved ? rejectionReason : undefined,
      });

      toast.success(`Documento ${approved ? 'aprovado' : 'rejeitado'} com sucesso`);
      setSelectedDocument(null);
      setReviewNotes('');
      setRejectionReason('');
      loadDashboardData();
    } catch (error: any) {
      console.error('Erro ao revisar documento:', error);
      toast.error('Erro ao revisar documento');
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
      case 'under_review': return 'text-blue-600 bg-blue-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return <CheckCircle className="h-4 w-4" />;
      case 'pending': return <Clock className="h-4 w-4" />;
      case 'rejected': return <XCircle className="h-4 w-4" />;
      case 'under_review': return <Eye className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Carregando dashboard admin...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Admin Dashboard - Verificação de Identidade</title>
        <meta name="description" content="Dashboard administrativo para gerenciar verificações e usuários" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-white shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center">
                <Shield className="h-8 w-8 text-red-600" />
                <span className="ml-2 text-xl font-bold text-gray-900">
                  Admin Dashboard
                </span>
              </div>
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => router.push('/dashboard')}
                  className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium"
                >
                  Dashboard Usuário
                </button>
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
              Painel Administrativo
            </h1>
            <p className="text-gray-600">
              Gerencie verificações, documentos e usuários do sistema
            </p>
          </div>

          {/* Stats Cards */}
          {stats && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total de Usuários</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.totalUsers}</p>
                  </div>
                  <Users className="h-8 w-8 text-blue-500" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Verificações Pendentes</p>
                    <p className="text-2xl font-bold text-yellow-600">{stats.pendingVerifications}</p>
                  </div>
                  <Clock className="h-8 w-8 text-yellow-500" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Documentos Pendentes</p>
                    <p className="text-2xl font-bold text-orange-600">{stats.pendingDocuments}</p>
                  </div>
                  <FileText className="h-8 w-8 text-orange-500" />
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Aprovados Hoje</p>
                    <p className="text-2xl font-bold text-green-600">{stats.approvedToday}</p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-green-500" />
                </div>
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="bg-white rounded-lg shadow-sm mb-8">
            <div className="border-b border-gray-200">
              <nav className="-mb-px flex space-x-8 px-6">
                {[
                  { id: 'overview', name: 'Visão Geral', icon: Activity },
                  { id: 'verifications', name: 'Verificações', icon: Shield },
                  { id: 'documents', name: 'Documentos', icon: FileText },
                  { id: 'users', name: 'Usuários', icon: Users },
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
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Recent Verifications */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">
                        Verificações Recentes
                      </h3>
                      <div className="space-y-3">
                        {pendingVerifications.slice(0, 5).map((verification) => (
                          <div key={verification.id} className="border rounded-lg p-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium text-gray-900">
                                  {verification.user.fullName}
                                </p>
                                <p className="text-sm text-gray-600">
                                  {verification.user.email}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {new Date(verification.createdAt).toLocaleDateString('pt-BR')}
                                </p>
                              </div>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center ${getStatusColor(verification.status)}`}>
                                {getStatusIcon(verification.status)}
                                <span className="ml-1 capitalize">{verification.status}</span>
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Recent Documents */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">
                        Documentos Recentes
                      </h3>
                      <div className="space-y-3">
                        {pendingDocuments.slice(0, 5).map((document) => (
                          <div key={document.id} className="border rounded-lg p-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium text-gray-900">
                                  {document.user.fullName}
                                </p>
                                <p className="text-sm text-gray-600 capitalize">
                                  {document.type} - {document.side}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {new Date(document.uploadedAt).toLocaleDateString('pt-BR')}
                                </p>
                              </div>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center ${getStatusColor(document.status)}`}>
                                {getStatusIcon(document.status)}
                                <span className="ml-1 capitalize">{document.status}</span>
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Verifications Tab */}
              {activeTab === 'verifications' && (
                <div>
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-semibold text-gray-900">
                      Verificações Pendentes ({pendingVerifications.length})
                    </h3>
                    <button
                      onClick={loadDashboardData}
                      className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors"
                    >
                      Atualizar
                    </button>
                  </div>
                  
                  {pendingVerifications.length === 0 ? (
                    <div className="text-center py-12">
                      <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600">Nenhuma verificação pendente</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {pendingVerifications.map((verification) => (
                        <div key={verification.id} className="border rounded-lg p-6">
                          <div className="flex items-center justify-between mb-4">
                            <div>
                              <h4 className="font-medium text-gray-900">
                                {verification.user.fullName}
                              </h4>
                              <p className="text-sm text-gray-600">{verification.user.email}</p>
                              <p className="text-sm text-gray-600">{verification.user.phone}</p>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-sm font-medium flex items-center ${getStatusColor(verification.status)}`}>
                              {getStatusIcon(verification.status)}
                              <span className="ml-1 capitalize">{verification.status}</span>
                            </span>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                            <div>
                              <p className="text-sm font-medium text-gray-600">Tipo</p>
                              <p className="text-sm text-gray-900 capitalize">{verification.type}</p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-600">Criado em</p>
                              <p className="text-sm text-gray-900">
                                {new Date(verification.createdAt).toLocaleDateString('pt-BR')}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-600">Atualizado em</p>
                              <p className="text-sm text-gray-900">
                                {new Date(verification.updatedAt).toLocaleDateString('pt-BR')}
                              </p>
                            </div>
                          </div>

                          <div className="flex space-x-3">
                            <button
                              onClick={() => setSelectedVerification(verification)}
                              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              Revisar
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Documents Tab */}
              {activeTab === 'documents' && (
                <div>
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-semibold text-gray-900">
                      Documentos Pendentes ({pendingDocuments.length})
                    </h3>
                    <button
                      onClick={loadDashboardData}
                      className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors"
                    >
                      Atualizar
                    </button>
                  </div>
                  
                  {pendingDocuments.length === 0 ? (
                    <div className="text-center py-12">
                      <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600">Nenhum documento pendente</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {pendingDocuments.map((document) => (
                        <div key={document.id} className="border rounded-lg p-6">
                          <div className="flex items-center justify-between mb-4">
                            <div>
                              <h4 className="font-medium text-gray-900">
                                {document.user.fullName}
                              </h4>
                              <p className="text-sm text-gray-600">{document.user.email}</p>
                              <p className="text-sm text-gray-600 capitalize">
                                {document.type} - {document.side}
                              </p>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-sm font-medium flex items-center ${getStatusColor(document.status)}`}>
                              {getStatusIcon(document.status)}
                              <span className="ml-1 capitalize">{document.status}</span>
                            </span>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div>
                              <p className="text-sm font-medium text-gray-600">Arquivo</p>
                              <p className="text-sm text-gray-900">{document.filename}</p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-600">Enviado em</p>
                              <p className="text-sm text-gray-900">
                                {new Date(document.uploadedAt).toLocaleDateString('pt-BR')}
                              </p>
                            </div>
                          </div>

                          <div className="flex space-x-3">
                            <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center">
                              <Eye className="h-4 w-4 mr-2" />
                              Visualizar
                            </button>
                            <button
                              onClick={() => setSelectedDocument(document)}
                              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center"
                            >
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Revisar
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Users Tab */}
              {activeTab === 'users' && (
                <div>
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-semibold text-gray-900">
                      Usuários ({users.length})
                    </h3>
                    <div className="flex space-x-3">
                      <button className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors flex items-center">
                        <Download className="h-4 w-4 mr-2" />
                        Exportar
                      </button>
                      <button
                        onClick={loadDashboardData}
                        className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors"
                      >
                        Atualizar
                      </button>
                    </div>
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Usuário
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Status
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Role
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Criado em
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Ações
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {users.map((user) => (
                          <tr key={user.id}>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div>
                                <div className="text-sm font-medium text-gray-900">
                                  {user.fullName}
                                </div>
                                <div className="text-sm text-gray-500">{user.email}</div>
                                <div className="text-sm text-gray-500">{user.phone}</div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${getStatusColor(user.status)}`}>
                                {user.status === 'active' ? 'Ativo' : 
                                 user.status === 'pending' ? 'Pendente' : 
                                 user.status === 'suspended' ? 'Suspenso' : 'Verificado'}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 capitalize">
                              {user.role}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {new Date(user.createdAt).toLocaleDateString('pt-BR')}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                              <button className="text-blue-600 hover:text-blue-900">
                                <Eye className="h-4 w-4" />
                              </button>
                              <button className="text-green-600 hover:text-green-900">
                                <UserCheck className="h-4 w-4" />
                              </button>
                              <button className="text-red-600 hover:text-red-900">
                                <UserX className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Review Modals */}
        {selectedVerification && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
              <div className="mt-3">
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  Revisar Verificação
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  Usuário: {selectedVerification.user.fullName}
                </p>
                
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Observações
                  </label>
                  <textarea
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    rows={3}
                    placeholder="Adicione observações sobre a verificação..."
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Motivo da Rejeição (se aplicável)
                  </label>
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    rows={2}
                    placeholder="Motivo da rejeição..."
                  />
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={() => handleReviewVerification(selectedVerification.id, true)}
                    className="flex-1 bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors flex items-center justify-center"
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Aprovar
                  </button>
                  <button
                    onClick={() => handleReviewVerification(selectedVerification.id, false)}
                    className="flex-1 bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition-colors flex items-center justify-center"
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Rejeitar
                  </button>
                  <button
                    onClick={() => {
                      setSelectedVerification(null);
                      setReviewNotes('');
                      setRejectionReason('');
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {selectedDocument && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
              <div className="mt-3">
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  Revisar Documento
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  Usuário: {selectedDocument.user.fullName}
                </p>
                <p className="text-sm text-gray-600 mb-4">
                  Documento: {selectedDocument.type.toUpperCase()} - {selectedDocument.side}
                </p>
                
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Observações
                  </label>
                  <textarea
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    rows={3}
                    placeholder="Adicione observações sobre o documento..."
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Motivo da Rejeição (se aplicável)
                  </label>
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    rows={2}
                    placeholder="Motivo da rejeição..."
                  />
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={() => handleReviewDocument(selectedDocument.id, true)}
                    className="flex-1 bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors flex items-center justify-center"
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Aprovar
                  </button>
                  <button
                    onClick={() => handleReviewDocument(selectedDocument.id, false)}
                    className="flex-1 bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition-colors flex items-center justify-center"
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Rejeitar
                  </button>
                  <button
                    onClick={() => {
                      setSelectedDocument(null);
                      setReviewNotes('');
                      setRejectionReason('');
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

