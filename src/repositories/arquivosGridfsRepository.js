import mongoose from "mongoose";

// Armazenamento dos arquivos anexados, no GridFS do próprio MongoDB.
//
// Por que não a pasta uploads/ com express.static (como no enunciado)?
// No Render, o disco do serviço é temporário: a pasta é apagada a cada
// deploy ou reinício, e os anexos se perderiam. O GridFS guarda os arquivos
// no banco (o MongoDB Atlas, em produção), em pedaços de até 255 KB, nas
// coleções anexos.files (dados do arquivo) e anexos.chunks (conteúdo).
// Só esta camada conhece o GridFS: trocar de armazenamento é trocar este
// arquivo, mantendo os mesmos métodos.

const BUCKET = "anexos";

// O "bucket" é o ponto de acesso do GridFS; precisa da conexão já aberta
function bucket() {
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: BUCKET,
  });
}

function paraObjectId(id) {
  return new mongoose.Types.ObjectId(String(id));
}

export const arquivosRepository = {
  // Grava o conteúdo (Buffer) e devolve o id do arquivo
  salvar({ buffer, nome, tipo }) {
    return new Promise((resolve, reject) => {
      const envio = bucket().openUploadStream(nome, { metadata: { tipo } });
      envio.on("error", reject);
      envio.on("finish", () => resolve(envio.id.toString()));
      envio.end(buffer);
    });
  },

  // Stream de leitura, para enviar o arquivo na resposta sem carregá-lo
  // inteiro na memória
  abrirLeitura(id) {
    return bucket().openDownloadStream(paraObjectId(id));
  },

  // Apagar um arquivo que já não existe não é erro
  async excluir(id) {
    try {
      await bucket().delete(paraObjectId(id));
    } catch (erro) {
      if (!/file not found/i.test(erro.message)) throw erro;
    }
  },
};
