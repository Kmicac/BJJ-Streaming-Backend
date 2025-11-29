import { Global, Injectable, Logger, Module, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Consumer, Kafka, Producer } from 'kafkajs';

@Injectable()
export class KafkaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaService.name);
  private kafka: Kafka;
  private producer: Producer;
  private consumers: Map<string, Consumer> = new Map();

  async onModuleInit() {
    this.kafka = new Kafka({
      clientId: process.env.KAFKA_CLIENT_ID || 'bjj-streaming-backend',
      brokers: [process.env.KAFKA_BROKER || 'localhost:9092'],
      retry: {
        initialRetryTime: 300,
        retries: 10,
      },
    });

    this.producer = this.kafka.producer();

    try {
      await this.producer.connect();
      this.logger.log('✅ Kafka producer connected successfully');
    } catch (error) {
      this.logger.error('❌ Failed to connect Kafka producer:', error as Error);
    }
  }

  async onModuleDestroy() {
    await this.producer.disconnect();

    for (const [topic, consumer] of this.consumers.entries()) {
      await consumer.disconnect();
      this.logger.log(`Kafka consumer for topic ${topic} disconnected`);
    }

    this.logger.log('Kafka disconnected');
  }

  async publish(topic: string, message: any): Promise<void> {
    try {
      await this.producer.send({
        topic,
        messages: [
          {
            key: message.id || Date.now().toString(),
            value: JSON.stringify(message),
            timestamp: Date.now().toString(),
          },
        ],
      });

      this.logger.debug(`Message published to topic: ${topic}`);
    } catch (error) {
      this.logger.error(`Failed to publish message to ${topic}:`, error as Error);
      throw error;
    }
  }

  async publishBatch(topic: string, messages: any[]): Promise<void> {
    try {
      await this.producer.send({
        topic,
        messages: messages.map((msg) => ({
          key: msg.id || Date.now().toString(),
          value: JSON.stringify(msg),
          timestamp: Date.now().toString(),
        })),
      });

      this.logger.debug(`Batch of ${messages.length} messages published to topic: ${topic}`);
    } catch (error) {
      this.logger.error(`Failed to publish batch to ${topic}:`, error as Error);
      throw error;
    }
  }

  async subscribe(
    topic: string,
    groupId: string,
    callback: (message: any) => Promise<void>,
  ): Promise<void> {
    const consumer = this.kafka.consumer({ groupId });

    try {
      await consumer.connect();
      await consumer.subscribe({ topic, fromBeginning: false });

      await consumer.run({
        eachMessage: async ({ topic: msgTopic, partition, message }) => {
          try {
            const value = JSON.parse(message.value?.toString() || '{}');
            await callback(value);
          } catch (error) {
            this.logger.error(`Error processing message from ${msgTopic}:`, error as Error);
          }
        },
      });

      this.consumers.set(topic, consumer);
      this.logger.log(`✅ Subscribed to Kafka topic: ${topic} with group: ${groupId}`);
    } catch (error) {
      this.logger.error(`Failed to subscribe to topic ${topic}:`, error as Error);
      throw error;
    }
  }
}

@Global()
@Module({
  providers: [KafkaService],
  exports: [KafkaService],
})
export class KafkaModule {}
