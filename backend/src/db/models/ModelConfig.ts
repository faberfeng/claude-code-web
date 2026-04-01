import { DataTypes, Model } from 'sequelize';

export class ModelConfig extends Model {
  declare id: string;
  declare name: string;
  declare apiKey: string;
  declare baseUrl: string;
  declare model: string;
  declare isDefault: boolean;
  declare description?: string;
  declare createdAt: Date;
  declare updatedAt: Date;
}
