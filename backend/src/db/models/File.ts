import { DataTypes, Model } from 'sequelize';

export class File extends Model {
  declare path: string;
  declare content: string;
  declare size: number;
  declare created: Date;
  declare modified: Date;
}
