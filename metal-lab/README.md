# Metal Lab – Áudio Digital no Palco

Aplicação web educativa e interativa para a disciplina de **Sistemas Multimídia**, ensinando conceitos de áudio digital por meio da metáfora de um palco de heavy metal.

## Como executar
- **Modo simples:** abra `index.html` diretamente no navegador (Chrome, Edge ou Firefox).
- **Modo servidor local (recomendado para carregamento automático de arquivos em `assets/`):**
  ```bash
  cd metal-lab
  python -m http.server 8000
  ```
  Depois acesse `http://localhost:8000`.

## Estrutura do sistema
- **Palco (`#/`):** navegação não linear para os 6 módulos e materiais de apoio.
- **6 Módulos interativos:**
  1. **Amplificador (`#/m/amp`):** Onda sonora, frequência, amplitude, formas de onda, distorção (`WaveShaperNode`), osciloscópio em Canvas e verificação rápida.
  2. **Microfone (`#/m/mic`):** Animação Canvas de amostragem, quantização e critério de Nyquist + verificação rápida.
  3. **Bateria (`#/m/drums`):** Bateria eletrônica sintetizada (5 pads + sequenciador de 16 passos), laboratório real de reamostragem e quantização, gráfico de onda/erro/espectro (Nyquist), comparador A/B, atividade às cegas e suporte a WAV do grupo.
  4. **Teclado (`#/m/keys`):** Protocolo MIDI, teclado de 2 oitavas, sequenciador de 16 passos, piano roll, leitor/gravador `.mid` e desafio da nota.
  5. **Caixa de som (`#/m/speaker`):** Formatos de áudio (WAV, FLAC, MP3, MIDI), comparador de tamanhos, comparador A/B com corte espectral simulado, compressão sem perdas real em JS (Delta + VLQ com erro 0) e atividade de escolha de formato.
  6. **Vocalista (`#/m/vocal`):** Síntese de voz (`Web Speech API`), pipeline TTS, presets e desafio de parâmetros.
- **Apoio e avaliação:** Cartaz (`#/cartaz`), Estante (`#/estante`), Glossário (`#/glossario`), Demonstração Musical (`#/demonstracao`) e Quiz geral (`#/quiz`, 20 perguntas, sorteio de 5 sem repetição).

## Documentação e entrega
- Documentação técnica e inventário em `docs/`.
- Materiais finais de entrega em `entrega/` (`Relatorio_Tecnico_Metal_Lab.pdf`, `Apresentacao_Metal_Lab.pptx`, `Roteiro_Apresentacao_15min.md`).
