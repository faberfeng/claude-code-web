import { DataTypes, Model } from 'sequelize';

export class Session extends Model {
  declare id: string;
  declare socketId: string;
  declare modelId?: string;
  declare status: 'active' | 'closed' | 'disconnected';
  declare commands: string[];
  declare createdAt: Date;
  declare updatedAt: Date;
}
