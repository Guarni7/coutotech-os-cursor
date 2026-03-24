# Coutotech-OS — Gerando o Instalador Windows

## Pré-requisitos

1. **Inno Setup** instalado — [Download aqui](https://jrsoftware.org/isdl.php)
2. Pacote `CoutotechOS-Local.zip` já gerado via `package.bat`

## Passos

1. Execute `package.bat` para gerar o pacote:
   ```
   cd self-hosted
   package.bat
   ```

2. Extraia o `CoutotechOS-Local.zip` na raiz do projeto (ficará a pasta `CoutotechOS-Local/`)

3. (Opcional) Coloque um arquivo `coutotech.ico` na pasta `self-hosted/installer/`

4. Abra o Inno Setup Compiler e compile `self-hosted/installer/coutotech-setup.iss`

5. O instalador será gerado em `self-hosted/dist-installer/CoutotechOS-Setup.exe`

## Distribuição

Envie apenas o arquivo `CoutotechOS-Setup.exe` ao cliente. Ele contém tudo que é necessário.
