const ftp = require('basic-ftp');
require('dotenv').config();

class FTPClient {
  constructor() {
    this.client = new ftp.Client();
    this.config = {
      host: process.env.FTP_HOST,
      user: process.env.FTP_USER,
      password: process.env.FTP_PASSWORD,
      secure: false // InfinityFree typically uses non-secure FTP
    };
    this.basePath = process.env.FTP_BASE_PATH || '/htdocs/uploads/products';
    this.baseUrl = process.env.FTP_BASE_URL || '';
  }

  async connect() {
    try {
      await this.client.access(this.config);
      return true;
    } catch (error) {
      console.error('FTP connection error:', error);
      throw error;
    }
  }

  async uploadFile(localPath, remoteFileName) {
    try {
      await this.connect();
      await this.client.ensureDir(this.basePath);
      await this.client.uploadFrom(localPath, `${this.basePath}/${remoteFileName}`);
      this.client.close();
      return `${this.baseUrl}/${remoteFileName}`;
    } catch (error) {
      console.error('FTP upload error:', error);
      this.client.close();
      throw error;
    }
  }

  async deleteFile(fileName) {
    try {
      await this.connect();
      await this.client.remove(`${this.basePath}/${fileName}`);
      this.client.close();
      return true;
    } catch (error) {
      console.error('FTP delete error:', error);
      this.client.close();
      throw error;
    }
  }
}

module.exports = new FTPClient();

