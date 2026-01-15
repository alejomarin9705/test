import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const PrivacyPolicy = () => {
  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle className="text-3xl font-bold">Política de Privacidad</CardTitle>
        </CardHeader>
        <CardContent className="prose prose-slate dark:prose-invert max-w-none">
          <p className="text-lg text-muted-foreground mb-6">
            Última actualización: {new Date().toLocaleDateString()}
          </p>

          <h3>1. Introducción</h3>
          <p>
            Bienvenido a SocialPulse ("nosotros", "nuestro"). Respetamos su privacidad y nos comprometemos a proteger sus datos personales. 
            Esta política de privacidad le informará sobre cómo cuidamos sus datos personales cuando visita nuestro sitio web o utiliza nuestra aplicación
            y le informará sobre sus derechos de privacidad y cómo la ley lo protege.
          </p>

          <h3>2. Datos que recopilamos</h3>
          <p>
            Podemos recopilar, usar, almacenar y transferir diferentes tipos de datos personales sobre usted, que hemos agrupado de la siguiente manera:
          </p>
          <ul>
            <li><strong>Datos de Identidad:</strong> incluye nombre, apellido, nombre de usuario o identificador similar.</li>
            <li><strong>Datos de Contacto:</strong> incluye dirección de correo electrónico.</li>
            <li><strong>Datos Técnicos:</strong> incluye dirección IP, datos de inicio de sesión, tipo y versión del navegador, configuración de zona horaria y ubicación.</li>
            <li><strong>Datos de Uso:</strong> incluye información sobre cómo usa nuestro sitio web y servicios.</li>
            <li><strong>Datos de Redes Sociales:</strong> cuando conecta su cuenta de Instagram/Facebook, recopilamos información pública de su perfil y datos analíticos necesarios para el funcionamiento de la aplicación (comentarios, métricas de engagement, etc.), estrictamente bajo los permisos que usted otorga.</li>
          </ul>

          <h3>3. Cómo usamos sus datos</h3>
          <p>
            Solo usaremos sus datos personales cuando la ley lo permita. Más comúnmente, usaremos sus datos personales en las siguientes circunstancias:
          </p>
          <ul>
            <li>Para registrarlo como nuevo usuario.</li>
            <li>Para prestar el servicio de análisis de métricas y comentarios que ofrece nuestra aplicación.</li>
            <li>Para gestionar nuestra relación con usted.</li>
            <li>Para mejorar nuestro sitio web, productos/servicios, marketing y experiencias de los clientes.</li>
          </ul>

          <h3>4. Uso de Datos de Meta (Facebook/Instagram)</h3>
          <p>
            Nuestra aplicación utiliza las APIs de Meta para proporcionar servicios de análisis. No compartimos sus datos personales con terceros no autorizados.
            Los datos obtenidos de Instagram (como comentarios y métricas) se utilizan exclusivamente para generar los reportes y análisis que usted solicita dentro de la plataforma.
            No vendemos ni comercializamos con sus datos.
          </p>
          <p>
            Puede revocar el acceso de nuestra aplicación a sus datos de Meta en cualquier momento desde la configuración de su cuenta de Facebook/Instagram.
          </p>

          <h3>5. Seguridad de los datos</h3>
          <p>
            Hemos implementado medidas de seguridad apropiadas para evitar que sus datos personales se pierdan accidentalmente, se usen o se acceda a ellos de forma no autorizada, se alteren o divulguen.
          </p>

          <h3>6. Contacto</h3>
          <p>
            Si tiene alguna pregunta sobre esta política de privacidad o nuestras prácticas de privacidad, contáctenos en:
            <br />
            Email: contacto@socialpulse-app.com
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default PrivacyPolicy;
