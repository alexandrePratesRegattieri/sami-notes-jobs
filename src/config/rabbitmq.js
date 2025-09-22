const { broker } = require('@oisamitech/sami-broker')

class RabbitMQ {
  constructor () {
    this.broker = broker
  }

  isValidJSON (str) {
    try {
      return JSON.parse(str)
    } catch (e) {
      return false
    }
  }

  async publish ({ source = null, routingKey = null, destination = null, message = null, delay = null }) {
    try {
      await this.broker.publish({
        ...source && { source },
        ...routingKey && { routingKey },
        ...destination && { destination },
        ...message && { message: JSON.stringify(message) },
        ...delay && { delay }
      })

      message && this.logger.info(`RabbitMQ - Published message: ${JSON.stringify(message)}`)
    } catch (err) {
      throw new Error(err)
    } finally {
      await this.close()
    }
  }

  async close () {
    await this.broker.close()
  }

  async consume (queue, usecase) {
    this.broker.consume(queue, async (err, res) => {
      if (err) {
        this.logger.error(`❌ ${queue} / Message failed: ${err.message}`)
        return
      }

      const content = res?.message?.content?.toString()
      this.logger.info(`🏁 Broker / Message received on queue - ${content}`)

      try {
        if (!this.isValidJSON(content)) {
          throw new Error('Invalid JSON message')
        }

        const message = JSON.parse(content)

        await this.consumeMessage(message, usecase)
        console.log('✅ Broker / Message executed successfully')

        await this.broker.acknowledgeSuccess(res?.channel, res?.message)
      } catch (error) {
        console.error(`❌ Broker / Error consuming message: ${error.message}`, { content })
        await this.broker.acknowledgeFail(res?.channel, res?.message)
      }
    })
  }

  async consumeMessage (message, usecase) {
    if (!message) {
      throw new Error('No message provided to consumeMessage')
    }

    await usecase.execute(message)
  }
}

module.exports = new RabbitMQ()
