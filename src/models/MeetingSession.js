const mongoose = require('mongoose');

/**
 * Schema para representar uma sessão de captura de reunião
 * Agrupa chunks de uma mesma sessão de captura
 */
const meetingSessionSchema = new mongoose.Schema({
  // Identificadores da reunião
  meetingId: {
    type: String,
    required: true,
    trim: true,
    index: true,
    description: 'ID da reunião do Google Meet (ex: deq-qvmk-ypb)'
  },
  
  meetingTitle: {
    type: String,
    trim: true,
    description: 'Título da reunião capturado da interface do Google Meet'
  },
  
  // Controle temporal
  startTime: {
    type: Date,
    required: true,
    index: true,
    description: 'Timestamp de início da captura'
  },
  
  endTime: {
    type: Date,
    default: null,
    description: 'Timestamp de fim da captura (null se ativa)'
  },
  
  date: {
    type: String,
    required: true,
    index: true,
    match: /^\d{4}-\d{2}-\d{2}$/,
    description: 'Data da reunião no formato YYYY-MM-DD'
  },
  
  // Dados do usuário
  userEmail: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    index: true,
    description: 'Email do usuário que iniciou a captura'
  },
  
  userName: {
    type: String,
    required: true,
    trim: true,
    description: 'Nome do usuário que iniciou a captura'
  },
  
  // Status e controle
  status: {
    type: String,
    required: true,
    enum: ['active', 'completed', 'archived'],
    default: 'active',
    index: true,
    description: 'Status da sessão: active, completed ou archived'
  },
  
  chunkCount: {
    type: Number,
    default: 0,
    description: 'Contador de chunks capturados nesta sessão'
  },
  
  lastChunkTime: {
    type: Date,
    description: 'Timestamp do último chunk recebido'
  },
  
  // Metadados
  totalWords: {
    type: Number,
    default: 0,
    description: 'Total de palavras capturadas na sessão'
  },
  
  duration: {

  archivedAt: {
    type: Date,
    default: null,
    description: 'Timestamp de quando a sessão foi arquivada'
  },
    type: Number,
    description: 'Duração da sessão em minutos'
  },
  
  // Timestamps automáticos
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  collection: 'meetingsessions'
});

// Índices compostos para consultas eficientes
meetingSessionSchema.index({ meetingId: 1, date: 1, userEmail: 1, status: 1 });
meetingSessionSchema.index({ userEmail: 1, date: -1 });
meetingSessionSchema.index({ status: 1, lastChunkTime: -1 });


meetingSessionSchema.statics.getStaleSessions = function(timeoutMinutes = 30) {
  const cutoffTime = new Date(Date.now() - (timeoutMinutes * 60 * 1000));
  return this.find({
    status: 'active',
    lastChunkTime: { $lt: cutoffTime }
  });
};

module.exports = mongoose.model('MeetingSession', meetingSessionSchema);
