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
            buildConfigField("String", "START_URL", "\"https://cdn.jsdelivr.net/gh/lachapabeisbol-lab/tigres-beisbol-analizador@ee9a42fd50992d494863344b7f0840f7052461ba/index.html\"")
        }
        create("narrador") {
            dimension = "app"
            applicationId = "com.tigresbeisbol.narrador.prueba"
            resValue("string", "app_name", "Tigres Narrador PRUEBA")
            buildConfigField("String", "START_URL", "\"https://cdn.jsdelivr.net/gh/lachapabeisbol-lab/tigres-beisbol-analizador@ee9a42fd50992d494863344b7f0840f7052461ba/narrador/index.html\"")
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
