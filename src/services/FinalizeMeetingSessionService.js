const broker = require('../config/rabbitmq');
const MeetingSession = require('../models/MeetingSession');

class FinalizeMeetingSessionService {
  async start () {
    const sessions = await MeetingSession.getStaleSessions();

    if (!sessions || sessions.length === 0) {
      console.log('Nenhuma sessão aberta encontrada');
    }

    for (const session of sessions) {
      broker.publish({
        source: 'sami',
          routingKey: 'sami-notes-meeting',
          destination: ['sami-notes.queue'],
          message: {
            meetingId: session.meetingId,
            status: session.status,
            endTime: session.endTime
          }
      });
      console.log(`Sessão ${session._id} enviada para finalização`);
    }
  }
}

module.exports = new FinalizeMeetingSessionService();