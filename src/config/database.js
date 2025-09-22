const mongoose = require('mongoose');

/**
 * Configuração e conexão com MongoDB
 */
class Database {
  constructor() {
    this.mongoose = mongoose;
    this.isConnected = false;
  }

  /**
   * Conectar ao MongoDB
   */
  async connect() {
    try {
      // String de conexão do MongoDB
      const mongoUri = process.env.MONGODB_URI || 'mongodb://admin:sami123@sami-mongo:27017/sami-notes?authSource=admin';
      
      console.log('🍃 Conectando ao MongoDB...');
      console.log(`📍 URI: ${mongoUri.replace(/:[^:]*@/, ':***@')}`); // Ocultar senha no log

      // Opções de conexão otimizadas
      const options = {
        maxPoolSize: 10, // Máximo de conexões simultâneas
        serverSelectionTimeoutMS: 10000, // Timeout de seleção do servidor (aumentado para Atlas)
        socketTimeoutMS: 45000, // Timeout do socket
        bufferCommands: true, // Habilitar buffering para MongoDB Atlas
        heartbeatFrequencyMS: 10000, // Frequência de heartbeat
        retryWrites: true, // Retry de escritas automático
        retryReads: true, // Retry de leituras automático
      };

      // Conectar
      await mongoose.connect(mongoUri, options);
      
      this.isConnected = true;
      
      console.log('✅ MongoDB conectado com sucesso!');
      console.log(`📊 Banco: ${mongoose.connection.db.databaseName}`);
      console.log(`🔗 Host: ${mongoose.connection.host}:${mongoose.connection.port}`);
      console.log(`📈 Estado: ${mongoose.connection.readyState === 1 ? 'Conectado' : 'Desconectado'}`);

    } catch (error) {
      console.error('❌ Erro ao conectar ao MongoDB:', error.message);
      this.isConnected = false;
      
      // Em ambiente de desenvolvimento, tentar novamente após 5 segundos
      if (process.env.NODE_ENV === 'development') {
        console.log('🔄 Tentando reconectar em 5 segundos...');
        setTimeout(() => this.connect(), 5000);
      } else {
        throw error;
      }
    }
  }

  /**
   * Desconectar do MongoDB
   */
  async disconnect() {
    try {
      await mongoose.connection.close();
      this.isConnected = false;
      console.log('🔌 MongoDB desconectado');
    } catch (error) {
      console.error('❌ Erro ao desconectar do MongoDB:', error.message);
    }
  }

  /**
   * Verificar status da conexão
   */
  getConnectionStatus() {
    const states = {
      0: 'Desconectado',
      1: 'Conectado', 
      2: 'Conectando',
      3: 'Desconectando'
    };

    return {
      state: mongoose.connection.readyState,
      status: states[mongoose.connection.readyState],
      isConnected: this.isConnected,
      database: mongoose.connection.db?.databaseName,
      host: mongoose.connection.host,
      port: mongoose.connection.port
    };
  }

  /**
   * Configurar event listeners para monitoramento
   */
  setupEventListeners() {
    // Conexão estabelecida
    mongoose.connection.on('connected', () => {
      console.log('🔗 MongoDB: Conexão estabelecida');
      this.isConnected = true;
    });

    // Erro de conexão
    mongoose.connection.on('error', (error) => {
      console.error('❌ MongoDB: Erro de conexão:', error.message);
      this.isConnected = false;
    });

    // Conexão perdida
    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️ MongoDB: Conexão perdida');
      this.isConnected = false;
    });

    // Tentativa de reconexão
    mongoose.connection.on('reconnected', () => {
      console.log('🔄 MongoDB: Reconectado com sucesso');
      this.isConnected = true;
    });

    // Fechamento da aplicação
    process.on('SIGINT', async () => {
      console.log('\n🛑 Encerrando aplicação...');
      await this.disconnect();
      process.exit(0);
    });

    // Término da aplicação
    process.on('SIGTERM', async () => {
      console.log('\n🔚 Aplicação sendo terminada...');
      await this.disconnect();
      process.exit(0);
    });
  }

  /**
   * Executar health check do banco
   */
  async healthCheck() {
    try {
      // Ping no banco
      await mongoose.connection.db.admin().ping();
      
      // Estatísticas básicas
      const stats = await mongoose.connection.db.stats();
      
      return {
        status: 'healthy',
        connected: this.isConnected,
        database: mongoose.connection.db.databaseName,
        collections: stats.collections,
        dataSize: `${(stats.dataSize / 1024 / 1024).toFixed(2)} MB`,
        indexSize: `${(stats.indexSize / 1024 / 1024).toFixed(2)} MB`,
        uptime: stats.uptime,
        timestamp: new Date()
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        connected: false,
        error: error.message,
        timestamp: new Date()
      };
    }
  }

  /**
   * Listar coleções do banco
   */
  async listCollections() {
    try {
      if (!this.isConnected) {
        throw new Error('MongoDB não está conectado');
      }

      const collections = await mongoose.connection.db.listCollections().toArray();
      
      console.log('📚 Coleções disponíveis:');
      collections.forEach(collection => {
        console.log(`  - ${collection.name}`);
      });

      return collections.map(c => c.name);
    } catch (error) {
      console.error('❌ Erro ao listar coleções:', error.message);
      throw error;
    }
  }

  /**
   * Obter estatísticas de uma coleção
   */
  async getCollectionStats(collectionName) {
    try {
      if (!this.isConnected) {
        throw new Error('MongoDB não está conectado');
      }

      const stats = await mongoose.connection.db.collection(collectionName).stats();
      
      return {
        collection: collectionName,
        count: stats.count,
        size: `${(stats.size / 1024).toFixed(2)} KB`,
        avgObjSize: `${stats.avgObjSize} bytes`,
        indexCount: stats.nindexes,
        totalIndexSize: `${(stats.totalIndexSize / 1024).toFixed(2)} KB`
      };
    } catch (error) {
      console.error(`❌ Erro ao obter stats da coleção ${collectionName}:`, error.message);
      throw error;
    }
  }

  /**
   * Executar limpeza de dados antigos (se necessário)
   */
  async cleanup(daysOld = 30) {
    try {
      if (!this.isConnected) {
        throw new Error('MongoDB não está conectado');
      }

      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);

      // Exemplo: limpar chunks muito antigos se necessário
      const result = await mongoose.connection.db.collection('chunks').deleteMany({
        createdAt: { $lt: cutoffDate },
        processed: true // Só limpar chunks já processados
      });

      console.log(`🧹 Limpeza concluída: ${result.deletedCount} documentos antigos removidos`);
      
      return result;
    } catch (error) {
      console.error('❌ Erro durante limpeza:', error.message);
      throw error;
    }
  }
}

// Exportar instância única (singleton)
module.exports = new Database(); 