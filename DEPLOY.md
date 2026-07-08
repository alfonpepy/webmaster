# Desplegar en la VM de Oracle Cloud (Nginx Proxy Manager por Docker)

## 1. Traer el sitio a la VM

```bash
ssh usuario@ip-de-la-vm
sudo mkdir -p /opt/infrahost
sudo chown $USER:$USER /opt/infrahost
git clone https://github.com/alfonpepy/webmaster.git /opt/infrahost
```

Para actualizar más adelante, solo hace falta:

```bash
cd /opt/infrahost && git pull
```

(los archivos están montados directo en el contenedor, no hace falta reiniciar nada)

## 2. Agregar el contenedor del sitio al docker-compose de NPM

Abrí el `docker-compose.yml` donde corre Nginx Proxy Manager y agregá este servicio
dentro del mismo bloque `services:` (así queda en la misma red que NPM y se pueden ver entre sí):

```yaml
  infrahost-web:
    image: nginx:alpine
    container_name: infrahost-web
    restart: unless-stopped
    volumes:
      - /opt/infrahost:/usr/share/nginx/html:ro
      - /opt/infrahost/deploy/nginx.conf:/etc/nginx/conf.d/default.conf:ro
```

Levantalo:

```bash
docker compose up -d
```

Si NPM y este contenedor NO están en el mismo `docker-compose.yml` (proyectos separados),
conectá el contenedor a la red de NPM manualmente:

```bash
docker network ls                        # buscá la red donde está NPM
docker network connect <red_de_npm> infrahost-web
```

## 3. Configurar el Proxy Host en NPM

En la interfaz web de Nginx Proxy Manager → **Proxy Hosts → Add Proxy Host**:

- **Domain Names:** `infrahost.com.py`, `www.infrahost.com.py`
- **Scheme:** http
- **Forward Hostname / IP:** `infrahost-web` (el nombre del contenedor)
- **Forward Port:** `80`
- Activar **Block Common Exploits**

Pestaña **SSL**:
- **SSL Certificate:** Request a new SSL Certificate (Let's Encrypt)
- Activar **Force SSL** y **HTTP/2 Support**
- Aceptar los términos y guardar

Como el DNS de `infrahost.com.py` ya apunta a la IP de esta VM, el certificado debería emitirse
solo. Después de guardar, entrá a `https://infrahost.com.py` para confirmar.

## Nota

El archivo `.htaccess` del repo es para hosting Apache (Hostinger) y no tiene efecto acá —
`deploy/nginx.conf` es el equivalente para este despliegue con nginx.
