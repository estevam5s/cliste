/**
 * Script para gerar ícones PWA em todos os tamanhos necessários
 * Uso: node scripts/generate-icons.js
 */

const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// Caminho da imagem original
const INPUT_IMAGE = path.join(__dirname, '../public/images/cliste-logo.png');
const OUTPUT_DIR = path.join(__dirname, '../public');

// Tamanhos necessários
const SIZES = [
  { size: 72, name: 'icon-72.png' },
  { size: 96, name: 'icon-96.png' },
  { size: 128, name: 'icon-128.png' },
  { size: 144, name: 'icon-144.png' },
  { size: 152, name: 'icon-152.png' },
  { size: 192, name: 'icon-192.png' },
  { size: 384, name: 'icon-384.png' },
  { size: 512, name: 'icon-512.png' },
  { size: 180, name: 'apple-touch-icon.png' },
];

// Função para gerar ícones
async function generateIcons() {
  console.log('🎨 Gerando ícones PWA...\n');

  // Verificar se a imagem de entrada existe
  if (!fs.existsSync(INPUT_IMAGE)) {
    console.error(`❌ Erro: Imagem não encontrada em ${INPUT_IMAGE}`);
    console.log('💡 Certifique-se de ter o arquivo cliste-logo.png em public/images/');
    process.exit(1);
  }

  try {
    // Gerar cada tamanho
    for (const { size, name } of SIZES) {
      const outputPath = path.join(OUTPUT_DIR, name);
      
      await sharp(INPUT_IMAGE)
        .resize(size, size, {
          fit: 'contain',
          background: { r: 0, g: 0, b: 0, alpha: 0 } // Fundo transparente
        })
        .png()
        .toFile(outputPath);
      
      console.log(`✅ ${name} (${size}x${size})`);
    }

    // Gerar favicon.ico (usando size 32)
    const faviconPath = path.join(OUTPUT_DIR, 'favicon.ico');
    await sharp(INPUT_IMAGE)
      .resize(32, 32)
      .toFile(faviconPath);
    
    console.log(`✅ favicon.ico (32x32)`);

    console.log('\n🎉 Todos os ícones foram gerados com sucesso!');
    console.log('\n📋 Próximos passos:');
    console.log('1. Verifique os ícones em public/');
    console.log('2. Teste o PWA em: chrome://flags/#enable-desktop-pwas');
    console.log('3. Rode o Lighthouse para validar');
    
  } catch (error) {
    console.error('❌ Erro ao gerar ícones:', error.message);
    process.exit(1);
  }
}

// Executar
generateIcons();
