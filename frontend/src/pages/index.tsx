import { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Shield, Users, CheckCircle, Smartphone } from 'lucide-react';

export default function Home() {
  const router = useRouter();

  const features = [
    {
      icon: Shield,
      title: 'Verificação Segura',
      description: 'Sistema robusto de verificação de identidade com múltiplas camadas de segurança.',
    },
    {
      icon: Users,
      title: 'Comunidade Exclusiva',
      description: 'Acesso a grupos WhatsApp verificados com membros autênticos.',
    },
    {
      icon: CheckCircle,
      title: 'Processo Rápido',
      description: 'Verificação automática em minutos com revisão manual quando necessário.',
    },
    {
      icon: Smartphone,
      title: 'Mobile First',
      description: 'Interface otimizada para dispositivos móveis com upload fácil de documentos.',
    },
  ];

  return (
    <>
      <Head>
        <title>Verificação de Identidade - Comunidade WhatsApp</title>
        <meta name="description" content="Plataforma segura de verificação de identidade para acesso a comunidades WhatsApp exclusivas." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-white">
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
                <Link
                  href="/login"
                  className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium"
                >
                  Entrar
                </Link>
                <Link
                  href="/register"
                  className="bg-primary-600 text-white hover:bg-primary-700 px-4 py-2 rounded-md text-sm font-medium"
                >
                  Começar
                </Link>
              </div>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
              Verificação de Identidade
              <span className="block text-primary-600">Segura e Rápida</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              Acesse comunidades WhatsApp exclusivas com verificação de identidade completa. 
              Upload de documentos, verificação facial e confirmação por SMS em um processo simples e seguro.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/register"
                className="bg-primary-600 text-white hover:bg-primary-700 px-8 py-3 rounded-lg text-lg font-medium transition-colors"
              >
                Começar Verificação
              </Link>
              <button
                onClick={() => router.push('#como-funciona')}
                className="border border-primary-600 text-primary-600 hover:bg-primary-50 px-8 py-3 rounded-lg text-lg font-medium transition-colors"
              >
                Como Funciona
              </button>
            </div>
          </div>

          {/* Features Grid */}
          <div id="como-funciona" className="mt-20">
            <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
              Como Funciona
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {features.map((feature, index) => (
                <div key={index} className="text-center">
                  <div className="bg-primary-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <feature.icon className="h-8 w-8 text-primary-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Process Steps */}
          <div className="mt-20 bg-white rounded-2xl shadow-lg p-8">
            <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
              Processo de Verificação
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
              {[
                { step: '1', title: 'Cadastro', desc: 'Email, senha e telefone' },
                { step: '2', title: 'Documentos', desc: 'Upload RG, CNH ou Passaporte' },
                { step: '3', title: 'Selfie', desc: 'Foto com liveness check' },
                { step: '4', title: 'SMS', desc: 'Confirmação por código' },
                { step: '5', title: 'Aprovação', desc: 'Acesso ao grupo WhatsApp' },
              ].map((item, index) => (
                <div key={index} className="text-center">
                  <div className="bg-primary-600 text-white w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 text-lg font-bold">
                    {item.step}
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Security Features */}
          <div className="mt-20 text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-8">
              Segurança e Privacidade
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              <div className="bg-white p-6 rounded-lg shadow-md">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Criptografia
                </h3>
                <p className="text-gray-600">
                  Todos os dados são criptografados em trânsito e repouso.
                </p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow-md">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  LGPD Compliant
                </h3>
                <p className="text-gray-600">
                  Totalmente em conformidade com a Lei Geral de Proteção de Dados.
                </p>
              </div>
              <div className="bg-white p-6 rounded-lg shadow-md">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Auditoria
                </h3>
                <p className="text-gray-600">
                  Logs imutáveis de todas as operações para transparência total.
                </p>
              </div>
            </div>
          </div>

          {/* CTA Section */}
          <div className="mt-20 bg-primary-600 rounded-2xl p-8 text-center text-white">
            <h2 className="text-3xl font-bold mb-4">
              Pronto para Começar?
            </h2>
            <p className="text-xl mb-8 opacity-90">
              Junte-se à comunidade verificada em menos de 10 minutos.
            </p>
            <Link
              href="/register"
              className="bg-white text-primary-600 hover:bg-gray-50 px-8 py-3 rounded-lg text-lg font-medium transition-colors inline-block"
            >
              Verificar Identidade
            </Link>
          </div>
        </main>

        {/* Footer */}
        <footer className="bg-gray-900 text-white mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="text-center">
              <div className="flex items-center justify-center mb-4">
                <Shield className="h-8 w-8 text-primary-400" />
                <span className="ml-2 text-xl font-bold">
                  VerificaçãoID
                </span>
              </div>
              <p className="text-gray-400 mb-4">
                Plataforma segura de verificação de identidade para comunidades WhatsApp.
              </p>
              <div className="flex justify-center space-x-6 text-sm text-gray-400">
                <Link href="/privacy" className="hover:text-white">
                  Privacidade
                </Link>
                <Link href="/terms" className="hover:text-white">
                  Termos de Uso
                </Link>
                <Link href="/contact" className="hover:text-white">
                  Contato
                </Link>
              </div>
              <p className="text-gray-500 text-sm mt-4">
                © 2024 VerificaçãoID. Todos os direitos reservados.
              </p>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}

