const FinalizeMeetingSessionService = require('./services/FinalizeMeetingSessionService');

const main = async () => {
  console.log('Iniciando FinalizeMeetingSessionService...');

  await FinalizeMeetingSessionService.start();

  console.log('FinalizeMeetingSessionService finalizado.');
}

main();
