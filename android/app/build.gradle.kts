plugins { id("com.android.application") }

android {
    namespace = "com.tigresbeisbol.mobile"
    compileSdk = 35

    defaultConfig {
        minSdk = 23
        targetSdk = 35
        versionCode = 3
        versionName = "1.0.2"
    }

    flavorDimensions += "app"
    productFlavors {
        create("analizador") {
            dimension = "app"
            applicationId = "com.tigresbeisbol.analizador"
            resValue("string", "app_name", "Tigres Analizador Prueba")
            buildConfigField("String", "START_URL", "\"https://raw.githack.com/lachapabeisbol-lab/tigres-beisbol-analizador/cde41a211f2feb466db4b6ce0abd04377d982d5a/index.html\"")
        }
        create("narrador") {
            dimension = "app"
            applicationId = "com.tigresbeisbol.narrador"
            resValue("string", "app_name", "Tigres Narrador PRUEBA")
            buildConfigField("String", "START_URL", "\"https://raw.githack.com/lachapabeisbol-lab/tigres-beisbol-analizador/cde41a211f2feb466db4b6ce0abd04377d982d5a/narrador/index.html\"")
        }
    }

    buildTypes {
        getByName("debug") {
            // Identificadores exclusivos: no sustituyen instalaciones anteriores.
            applicationIdSuffix = ".prueba212"
        }
    }

    buildFeatures { buildConfig = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

// Iconos de escritorio específicos para cada variante de la aplicación.
