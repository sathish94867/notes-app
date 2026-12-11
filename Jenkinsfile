pipeline {
    agent any

    tools {
        maven 'Maven3'   // Manage Jenkins > Tools la intha name la add pannanum
        jdk   'JDK17'    // same, JDK17
    }

    triggers {
        pollSCM('H/2 * * * *')   // webhook illana, every 2 min GitHub check pannum
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Build') {
            steps {
                sh 'mvn -B clean package -DskipTests'
            }
        }

        stage('Test') {
            steps {
                sh 'mvn -B test'
            }
            post {
                always {
                    junit 'target/surefire-reports/*.xml'
                }
            }
        }

        stage('Deploy to Render') {
            when {
                branch 'main'
            }
            steps {
                // Jenkins credential: Secret text, ID = render-deploy-hook
                withCredentials([string(credentialsId: 'render-deploy-hook', variable: 'HOOK_URL')]) {
                    sh 'curl -fsS -X POST "$HOOK_URL"'
                }
            }
        }
    }

    post {
        success { echo 'Pipeline success, Render deploy triggered.' }
        failure { echo 'Pipeline failed, console output paaru.' }
    }
}
