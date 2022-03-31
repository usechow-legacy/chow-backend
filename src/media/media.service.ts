import {
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Injectable, NotFoundException } from '@nestjs/common';
import { v1 } from 'uuid';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateMediaDto } from './dto/create-media.dto';
import { UpdateMediaDto } from './dto/update-media.dto';

@Injectable()
export class MediaService {
  private s3: S3Client;

  constructor(private prisma: PrismaService) {
    this.s3 = new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });
  }

  async create(file: Express.Multer.File, createMediaDto: CreateMediaDto) {
    // Creo la chiave univoca
    const key = v1() + '-' + file.originalname;

    try {
      // Aggiungo il file su S3
      await this.s3.send(
        new PutObjectCommand({
          Bucket: process.env.AWS_BUCKET,
          Body: file.buffer,
          Key: key,
        }),
      );

      // Salvo il record del file nel database
      const prismaResponse = await this.prisma.media.create({
        data: {
          filename: file.originalname,
          name: createMediaDto.name,
          key,
        },
      });

      return {
        ...prismaResponse,
        url: 'https://d1kk59bph88wq.cloudfront.net/' + key,
      };
    } catch (error) {
      return error;
    }
  }

  async findAll() {
    try {
      // Leggo tutti i record contenuti nella tabella
      const mediaList = await this.prisma.media.findMany();

      // Aggiungo l'attributo URL ad ogni oggetto
      const response = mediaList.map((media) => {
        return {
          ...media,
          url: 'https://d1kk59bph88wq.cloudfront.net/' + media.key,
        };
      });

      return response;
    } catch (error) {
      console.log(error);
      return error;
    }
  }

  async findOne(id: string) {
    try {
      // Cerco il media
      const media = await this.prisma.media.findUnique({
        where: { id: Number.parseInt(id) },
      });

      // Se non lo trovo lancio l'eccezione NOT FOUND
      if (!media) {
        throw new NotFoundException();
      }

      console.log(media);

      return {
        ...media,
        url: 'https://d1kk59bph88wq.cloudfront.net/' + media.key,
      };
    } catch (error) {
      console.log(error);
      return error;
    }

    return `This action returns a #${id} media`;
  }

  update(id: number, updateMediaDto: UpdateMediaDto) {
    return `This action updates a #${id} media`;
  }

  remove(id: number) {
    return `This action removes a #${id} media`;
  }
}
