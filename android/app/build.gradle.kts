plugins { id("com.android.application") }

android {
    namespace = "com.tigresbeisbol.mobile"
    compileSdk = 35

    defaultConfig {
        minSdk = 23
        targetSdk = 35
        versionCode = 2
        versionName = "1.0.1"
    }

    flavorDimensions += "app"
    productFlavors {
        create("analizador") {
            dimension = "app"
            applicationId = "com.tigresbeisbol.analizador"
            resValue("string", "app_name", "Tigres Analizador Prueba")
            buildConfigField("String", "START_URL", "\"https://cdn.jsdelivr.net/gh/lachapabeisbol-lab/tigres-beisbol-analizador@cde41a211f2feb466db4b6ce0abd04377d982d5a/index.html\"")
        }
        create("narrador") {
            dimension = "app"
            applicationId = "com.tigresbeisbol.narrador"
            resValue("string", "app_name", "Tigres Narrador PRUEBA")
            buildConfigField("String", "START_URL", "\"https://cdn.jsdelivr.net/gh/lachapabeisbol-lab/tigres-beisbol-analizador@cde41a211f2feb466db4b6ce0abd04377d982d5a/narrador/index.html\"")
        }
    }

    buildTypes {
        getByName("debug") {
            // Los APK de prueba se instalan en paralelo sin sustituir ni chocar
            // con las aplicaciones estables que el usuario ya tiene instaladas.
            applicationIdSuffix = ".prueba"
        }
    }

    buildFeatures { buildConfig = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

// Iconos de escritorio específicos para cada variante de la aplicación.
